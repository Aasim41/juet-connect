import { Capacitor } from '@capacitor/core';
import { isSupabaseConfigured, supabase } from './supabase';
import type { ClubAlertLevel, EventKind, PostAttachment, PostAudience, QuietHours } from './types';

interface JuetNativeBridge {
  openExternal?: (url: string) => void;
  consumePendingOAuthUrl?: () => string;
}

function getNativeBridge(): JuetNativeBridge | undefined {
  return (window as unknown as { JuetNative?: JuetNativeBridge }).JuetNative;
}

export const NATIVE_OAUTH_REDIRECT = 'in.juetconnect.app://auth/callback';

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export const backendApi = {
  isReady: isSupabaseConfigured,

  // Auth
  async signInWithGoogle(redirectTo?: string) {
    const client = requireClient();
    const isNative = Capacitor.isNativePlatform();
    if (isNative) {
      const res = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: NATIVE_OAUTH_REDIRECT,
          skipBrowserRedirect: true,
        },
      });
      if (!res.error && res.data?.url) {
        const bridge = getNativeBridge();
        if (bridge?.openExternal) {
          bridge.openExternal(res.data.url);
        } else {
          window.open(res.data.url, '_system');
        }
      }
      return res;
    }
    return client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectTo ?? window.location.origin },
    });
  },

  async signOut() {
    const client = requireClient();
    return client.auth.signOut();
  },

  async deleteAccount() {
    const client = requireClient();
    return client.functions.invoke('delete-account', { method: 'POST' });
  },

  // Public & authenticated reads
  async fetchClubs() {
    return requireClient().from('clubs').select('*').eq('is_active', true).order('name');
  },

  async fetchFestsAndEditions() {
    const client = requireClient();
    const [fests, editions] = await Promise.all([
      client.from('fests').select('*').order('name'),
      client.from('fest_editions').select('*').order('starts_on', { ascending: false }),
    ]);
    return { fests, editions };
  },

  async fetchPublishedEvents() {
    return requireClient().from('events').select('*').neq('status', 'draft').order('starts_at');
  },

  async fetchEventRegistrationCounts() {
    return requireClient().rpc('event_registration_counts');
  },

  async fetchVisiblePosts() {
    return requireClient().rpc('list_visible_posts');
  },

  async fetchVisibleReplies() {
    return requireClient().rpc('list_visible_replies');
  },

  async fetchPollVotes() {
    return requireClient().from('post_poll_votes').select('post_id, user_id, option_index');
  },

  async fetchPostReads(postId: string) {
    return requireClient().rpc('list_post_reads', { p_post_id: postId });
  },

  async fetchMyProfile(userId: string) {
    return requireClient().from('profiles').select('*').eq('id', userId).maybeSingle();
  },

  async fetchMyMemberships(userId: string) {
    return requireClient().from('club_members').select('*').eq('user_id', userId);
  },

  async fetchClubMembers(clubId: string) {
    return requireClient().rpc('list_club_members', { p_club_id: clubId });
  },

  async fetchMyRegistrations(userId: string) {
    return requireClient().from('registrations').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  },

  async fetchEventRegistrants(eventId: string) {
    return requireClient().rpc('event_registrants', { p_event_id: eventId });
  },

  async fetchMyNotifications() {
    return requireClient().from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
  },

  async fetchMyRoleRequests() {
    return requireClient().from('role_requests').select('*').order('created_at', { ascending: false });
  },

  async fetchRoleRequestsAdmin() {
    return requireClient().rpc('list_role_requests_admin');
  },

  async fetchReportsAdmin() {
    return requireClient().from('reports').select('*').order('created_at', { ascending: false });
  },

  async fetchAuditLogAdmin() {
    return requireClient().from('audit_log').select('*').order('created_at', { ascending: false }).limit(100);
  },

  async fetchMyFestOrganiserEditions(userId: string) {
    return requireClient().from('fest_organisers').select('edition_id').eq('user_id', userId);
  },

  async fetchSettings() {
    return requireClient().from('app_settings').select('*').eq('id', 1).maybeSingle();
  },

  // Profile
  async updateProfile(
    userId: string,
    updates: {
      full_name: string;
      enrolment_no: string | null;
      branch: string | null;
      year: number | null;
      phone: string | null;
      onboarded: boolean;
    },
  ) {
    return requireClient().from('profiles').update(updates).eq('id', userId);
  },

  // Club & membership RPCs (aligned with 0003_rpcs_and_cron.sql p_* params)
  async joinClub(clubId: string) {
    return requireClient().rpc('join_club', { p_club_id: clubId });
  },

  async leaveClub(clubId: string) {
    return requireClient().rpc('leave_club', { p_club_id: clubId });
  },

  async toggleMuteClub(clubId: string, userId: string, muted: boolean) {
    return requireClient()
      .from('club_members')
      .update({ muted })
      .eq('club_id', clubId)
      .eq('user_id', userId);
  },

  async setClubAlertLevel(clubId: string, userId: string, alertLevel: ClubAlertLevel) {
    return requireClient()
      .from('club_members')
      .update({ muted: alertLevel === 'muted', alert_level: alertLevel })
      .eq('club_id', clubId)
      .eq('user_id', userId);
  },

  async updateQuietHours(userId: string, quietHours: QuietHours) {
    return requireClient()
      .from('profiles')
      .update({
        quiet_hours_enabled: quietHours.enabled,
        quiet_hours_start: quietHours.start,
        quiet_hours_end: quietHours.end,
      })
      .eq('id', userId);
  },

  async getSystemHealthAdmin() {
    return requireClient().rpc('get_system_health_admin');
  },

  async sendTestPushSelf() {
    return requireClient().rpc('send_test_push_self');
  },

  // Bookmarks & post-event feedback (migration 0015)
  async fetchBookmarks(userId: string) {
    return requireClient()
      .from('bookmarks')
      .select('target_type, target_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
  },

  async addBookmark(userId: string, targetType: 'post' | 'event', targetId: string) {
    return requireClient()
      .from('bookmarks')
      .upsert(
        { user_id: userId, target_type: targetType, target_id: targetId },
        { onConflict: 'user_id,target_type,target_id' },
      );
  },

  async removeBookmark(userId: string, targetType: 'post' | 'event', targetId: string) {
    return requireClient()
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('target_type', targetType)
      .eq('target_id', targetId);
  },

  async submitEventFeedback(userId: string, eventId: string, rating: number, comment: string) {
    return requireClient()
      .from('event_feedback')
      .upsert(
        {
          event_id: eventId,
          user_id: userId,
          rating: Math.min(5, Math.max(1, Math.round(rating))),
          comment: comment.trim().slice(0, 600),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'event_id,user_id' },
      );
  },

  async fetchEventFeedbackManager(eventId: string) {
    return requireClient().rpc('list_event_feedback_manager', { p_event_id: eventId });
  },

  async decideMember(clubId: string, userId: string, approve: boolean) {
    return requireClient().rpc('decide_member', {
      p_club_id: clubId,
      p_user_id: userId,
      p_approve: approve,
    });
  },

  async setCoordinator(clubId: string, userId: string, enable: boolean) {
    return requireClient().rpc('set_coordinator', {
      p_club_id: clubId,
      p_user_id: userId,
      p_enabled: enable,
    });
  },

  // Role requests
  async submitRoleRequest(params: {
    requestedRole: 'coordinator' | 'organiser';
    clubId?: string | null;
    editionId?: string | null;
  }) {
    return requireClient().from('role_requests').insert({
      requested_role: params.requestedRole,
      club_id: params.clubId ?? null,
      edition_id: params.editionId ?? null,
      status: 'pending',
    });
  },

  async decideRoleRequest(requestId: string, approve: boolean) {
    return requireClient().rpc('decide_role_request', {
      p_request_id: requestId,
      p_approve: approve,
    });
  },

  // Events, registrations & manual UPI payments
  async registerForEvent(params: {
    eventId: string;
    answers: Record<string, string | boolean>;
    teamName?: string;
    joinCode?: string;
  }) {
    return requireClient().rpc('register', {
      p_event_id: params.eventId,
      p_answers: params.answers,
      p_team_name: params.teamName ?? null,
      p_join_code: params.joinCode ?? null,
    });
  },

  async cancelRegistration(registrationId: string) {
    return requireClient().rpc('cancel_registration', { p_registration_id: registrationId });
  },

  async submitUtr(registrationId: string, utr: string) {
    return requireClient().rpc('submit_utr', {
      p_registration_id: registrationId,
      p_raw_utr: utr,
    });
  },

  async reviewPayment(registrationId: string, approve: boolean, reason: string) {
    return requireClient().rpc('review_payment', {
      p_registration_id: registrationId,
      p_approve: approve,
      p_reason: reason || null,
    });
  },

  async toggleCheckIn(registrationId: string) {
    return requireClient().rpc('toggle_check_in', { p_registration_id: registrationId });
  },

  // Notices, replies, polls & read confirmations (club-scoped only)
  async createClubNotice(params: {
    clubId: string;
    title: string;
    body: string;
    audience: PostAudience;
    imagePath?: string | null;
    attachments?: PostAttachment[];
    isPinned?: boolean;
    pollQuestion?: string | null;
    pollOptions?: string[] | null;
    scheduledFor?: string | null;
    publishedAt?: string | null;
  }) {
    const payload: Record<string, unknown> = {
      club_id: params.clubId,
      edition_id: null,
      title: params.title,
      body: params.body,
      audience: params.audience,
      image_path: params.imagePath ?? null,
      is_pinned: Boolean(params.isPinned),
      poll_question: params.pollQuestion ?? null,
      poll_options: params.pollOptions ?? null,
    };
    if (params.attachments && params.attachments.length > 0) {
      payload.attachments = params.attachments;
    }
    if (params.scheduledFor) {
      payload.scheduled_for = params.scheduledFor;
    }
    if (params.publishedAt) {
      payload.published_at = params.publishedAt;
    }
    return requireClient()
      .from('posts')
      .insert(payload)
      .select('id')
      .single();
  },

  async updatePost(
    postId: string,
    updates: {
      title?: string;
      body?: string;
      is_pinned?: boolean;
      image_path?: string | null;
      attachments?: PostAttachment[];
      scheduled_for?: string | null;
      published_at?: string | null;
      updated_at?: string;
    },
  ) {
    return requireClient().from('posts').update(updates).eq('id', postId);
  },

  async deletePost(postId: string) {
    return requireClient().rpc('delete_post', { p_post_id: postId });
  },

  async togglePinPost(postId: string, isPinned: boolean) {
    return requireClient().from('posts').update({ is_pinned: isPinned }).eq('id', postId);
  },

  async votePoll(postId: string, userId: string, optionIndex: number) {
    return requireClient().from('post_poll_votes').upsert(
      { post_id: postId, user_id: userId, option_index: optionIndex },
      { onConflict: 'post_id,user_id' },
    );
  },

  async remindUnread(postId: string) {
    return requireClient().rpc('remind_unread_members', { p_post_id: postId });
  },

  async markPostRead(postId: string, userId: string) {
    return requireClient().from('post_reads').upsert(
      { post_id: postId, user_id: userId, read_at: new Date().toISOString() },
      { onConflict: 'post_id,user_id' },
    );
  },

  async createReply(postId: string, authorId: string, body: string) {
    return requireClient()
      .from('post_replies')
      .insert({
        post_id: postId,
        author_id: authorId,
        body: body.slice(0, 800),
      })
      .select('id, created_at')
      .single();
  },

  async deleteReply(replyId: string) {
    return requireClient().from('post_replies').delete().eq('id', replyId);
  },

  async markNotificationRead(id: string) {
    return requireClient()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id);
  },

  async markAllNotificationsRead(userId: string) {
    return requireClient()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);
  },

  async submitReport(targetType: 'post' | 'event', targetId: string, reason: string) {
    return requireClient().from('reports').insert({
      target_type: targetType,
      target_id: targetId,
      reason: reason.slice(0, 500),
    });
  },

  async resolveReport(reportId: string, resolvedBy: string) {
    return requireClient()
      .from('reports')
      .update({ resolved: true, resolved_by: resolvedBy, resolved_at: new Date().toISOString() })
      .eq('id', reportId);
  },

  async registerDeviceToken(token: string) {
    return requireClient().rpc('register_device', { p_token: token });
  },

  // Storage upload (respects 1 MB WebP limit & public/private buckets)
  async uploadImage(params: {
    bucket: 'media' | 'private-media';
    path: string;
    blob: Blob;
  }) {
    const client = requireClient();
    const res = await client.storage.from(params.bucket).upload(params.path, params.blob, {
      contentType: params.blob.type || 'image/webp',
      cacheControl: params.bucket === 'media' ? '31536000' : '3600',
      upsert: false,
    });
    if (res.error) return { path: null, url: null, error: res.error };
    if (params.bucket === 'media') {
      const { data } = client.storage.from('media').getPublicUrl(params.path);
      return { path: params.path, url: data.publicUrl, error: null };
    }
    const signed = await client.storage.from('private-media').createSignedUrl(params.path, 3600);
    return { path: params.path, url: signed.data?.signedUrl ?? null, error: signed.error };
  },

  async getImageUrl(bucket: 'media' | 'private-media', path: string): Promise<string | null> {
    const client = requireClient();
    if (bucket === 'media') {
      return client.storage.from('media').getPublicUrl(path).data.publicUrl;
    }
    const { data } = await client.storage.from('private-media').createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  },

  // Utility payload builder for public activities
  buildEventPayload(params: {
    clubId: string | null;
    editionId: string | null;
    kind: EventKind;
    title: string;
    description: string;
    venue: string;
    startsAt: string;
    endsAt: string;
    regClosesAt: string;
    capacity: number | null;
    feePaise: number;
    feeBasis: 'person' | 'team';
    upiId: string | null;
    upiPayeeName?: string | null;
    subClub?: string | null;
    teamMin?: number;
    teamMax?: number;
  }) {
    return {
      club_id: params.clubId,
      edition_id: params.editionId,
      kind: params.kind,
      title: params.title,
      description: params.description,
      sub_club: params.subClub ?? null,
      venue: params.venue,
      starts_at: params.startsAt,
      ends_at: params.endsAt,
      reg_closes_at: params.regClosesAt,
      capacity: params.capacity,
      team_min: params.teamMin ?? 1,
      team_max: params.teamMax ?? 1,
      fee_paise: params.feePaise,
      fee_basis: params.feeBasis,
      upi_id: params.upiId,
      upi_payee_name: params.upiPayeeName ?? null,
      members_only: false,
      status: 'published',
    };
  },
};
