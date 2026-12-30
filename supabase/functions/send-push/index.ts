// Supabase Edge Function: send-push
// Invoked by the statement-level notifications trigger (via pg_net) or pg_cron retry job.
// Authenticates strictly with the PUSH_WEBHOOK_SECRET shared header.
// Required Edge Function secrets:
//   - SUPABASE_URL
//   - SUPABASE_SERVICE_ROLE_KEY
//   - PUSH_WEBHOOK_SECRET
//   - FCM_SERVICE_ACCOUNT_JSON (Firebase service account JSON string)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface PendingNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  url: string;
}

interface FcmServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getFcmAccessToken(sa: FcmServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );

  const pemBody = sa.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const keyBytes = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    keyBytes.buffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(`${header}.${payload}`),
  );
  const assertion = `${header}.${payload}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`OAuth token exchange failed (${tokenRes.status})`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string };
  return tokenJson.access_token;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const expectedSecret = Deno.env.get('PUSH_WEBHOOK_SECRET');
  const providedSecret = req.headers.get('x-push-secret');
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const fcmJson = Deno.env.get('FCM_SERVICE_ACCOUNT_JSON');

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Supabase env missing' }), { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // Claim a batch of unsent notifications safely using a lease (FOR UPDATE SKIP LOCKED)
  const { data: rows, error: claimErr } = await supabase.rpc('claim_pending_notifications', {
    p_limit: 50,
  });
  if (claimErr) {
    return new Response(JSON.stringify({ error: claimErr.message }), { status: 500 });
  }

  const pending = (rows ?? []) as PendingNotification[];
  if (pending.length === 0) {
    return new Response(JSON.stringify({ processed: 0, sent: 0 }), { status: 200 });
  }

  if (!fcmJson) {
    return new Response(
      JSON.stringify({ error: 'FCM_SERVICE_ACCOUNT_JSON not configured', claimed: pending.length }),
      { status: 503 },
    );
  }

  const sa = JSON.parse(fcmJson) as FcmServiceAccount;
  const accessToken = await getFcmAccessToken(sa);
  const fcmEndpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;

  const userIds = Array.from(new Set(pending.map((n) => n.user_id)));
  const { data: tokensData } = await supabase
    .from('device_tokens')
    .select('token, user_id')
    .in('user_id', userIds);

  const tokensByUser = new Map<string, string[]>();
  for (const row of (tokensData ?? []) as Array<{ token: string; user_id: string }>) {
    const existing = tokensByUser.get(row.user_id) ?? [];
    existing.push(row.token);
    tokensByUser.set(row.user_id, existing);
  }

  const pushedIds: string[] = [];
  const deadTokens: string[] = [];
  let sentCount = 0;

  for (const notif of pending) {
    const tokens = tokensByUser.get(notif.user_id) ?? [];
    if (tokens.length === 0) {
      // No registered device tokens — still mark pushed so the inbox row stops retrying
      pushedIds.push(notif.id);
      continue;
    }

    for (const token of tokens) {
      const res = await fetch(fcmEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: notif.title, body: notif.body },
            data: { url: notif.url },
            android: {
              priority: 'high',
              notification: {
                channel_id: 'juet_default',
                sound: 'default',
              },
            },
            webpush: { fcm_options: { link: notif.url } },
          },
        }),
      });

      if (res.ok) {
        sentCount += 1;
      } else if (res.status === 404 || res.status === 410) {
        deadTokens.push(token);
      } else {
        const body = await res.text().catch(() => '');
        if (body.includes('UNREGISTERED') || body.includes('INVALID_ARGUMENT')) {
          deadTokens.push(token);
        }
      }
    }

    pushedIds.push(notif.id);
  }

  if (deadTokens.length > 0) {
    await supabase.from('device_tokens').delete().in('token', deadTokens);
  }
  if (pushedIds.length > 0) {
    await supabase
      .from('notifications')
      .update({ pushed_at: new Date().toISOString() })
      .in('id', pushedIds);
  }

  return new Response(
    JSON.stringify({ processed: pending.length, sent: sentCount, cleanedTokens: deadTokens.length }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
});
