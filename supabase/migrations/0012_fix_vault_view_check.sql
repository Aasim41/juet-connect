-- JUET Connect — Migration 0012: Fix Vault View Existence Check
-- vault.decrypted_secrets is a PostgreSQL VIEW, not a base table in pg_tables.
-- Using to_regclass('vault.decrypted_secrets') fixes push wakeup triggers,
-- the 5-minute cron retry sweep, and the Admin System Health diagnostic.

create or replace function public.trigger_send_push_safe()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_secret text;
begin
  if exists (select 1 from pg_extension where extname = 'pg_net')
     and to_regclass('vault.decrypted_secrets') is not null then
    execute 'select decrypted_secret from vault.decrypted_secrets where name = ''push_webhook_secret'' limit 1'
      into v_secret;
    if v_secret is not null and v_secret <> '' then
      execute format(
        'select net.http_post(url := %L, headers := %L::jsonb, body := %L::jsonb)',
        'https://tfnqcxoemultkznwsbir.supabase.co/functions/v1/send-push',
        jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret)::text,
        '{}'
      );
    end if;
  end if;
  return null;
exception when others then
  return null;
end;
$$;

create or replace function public.get_system_health_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_pg_net boolean := false;
  v_pg_cron boolean := false;
  v_has_vault_secret boolean := false;
  v_cron_jobs int := 0;
  v_pending_notifs int := 0;
  v_device_tokens int := 0;
begin
  if not is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;

  select exists (select 1 from pg_extension where extname = 'pg_net') into v_pg_net;
  select exists (select 1 from pg_extension where extname = 'pg_cron') into v_pg_cron;

  if to_regclass('vault.decrypted_secrets') is not null then
    execute 'select exists (select 1 from vault.decrypted_secrets where name = ''push_webhook_secret'' and coalesce(decrypted_secret, '''') <> '''')'
      into v_has_vault_secret;
  end if;

  if v_pg_cron then
    execute 'select count(*)::int from cron.job where active = true'
      into v_cron_jobs;
  end if;

  select count(*)::int into v_pending_notifs from notifications where pushed_at is null;
  select count(*)::int into v_device_tokens from device_tokens;

  return jsonb_build_object(
    'pg_net_enabled', v_pg_net,
    'pg_cron_enabled', v_pg_cron,
    'push_secret_configured', v_has_vault_secret,
    'cron_jobs_count', v_cron_jobs,
    'pending_notifications_count', v_pending_notifs,
    'device_tokens_count', v_device_tokens
  );
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobname) from cron.job where jobname = 'juet_retry_pending_pushes';
    perform cron.schedule(
      'juet_retry_pending_pushes',
      '*/5 * * * *',
      $job$
        do $inner$
        declare v_secret text;
        begin
          if exists (select 1 from pg_extension where extname = 'pg_net')
             and to_regclass('vault.decrypted_secrets') is not null
             and exists (select 1 from public.notifications where pushed_at is null) then
            select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_webhook_secret' limit 1;
            if coalesce(v_secret, '') <> '' then
              perform net.http_post(
                url := 'https://tfnqcxoemultkznwsbir.supabase.co/functions/v1/send-push',
                headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
                body := '{}'::jsonb
              );
            end if;
          end if;
        end $inner$;
      $job$
    );
  end if;
exception when others then
  null;
end $$;
