-- JUET Connect — Migration 0011:
-- 1. Scheduled notices (scheduled_for / published_at)
-- 2. Multi-image & PDF notice attachments (attachments jsonb)
-- 3. Per-club alert levels (all | pinned_only | muted) & profile quiet hours
-- 4. Automated 24h / 2h event reminder dispatch + pg_cron scheduling (safe/idempotent)
-- 5. Admin-only push/cron/Vault health check RPC (returns booleans only, never secrets)

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table posts
  add column if not exists attachments jsonb not null default '[]'::jsonb,
  add column if not exists scheduled_for timestamptz,
  add column if not exists published_at timestamptz;

update posts
set published_at = created_at
where published_at is null and scheduled_for is null;

alter table club_members
  add column if not exists alert_level text not null default 'all'
    check (alert_level in ('all', 'pinned_only', 'muted'));

update club_members
set alert_level = 'muted'
where muted = true and alert_level = 'all';

alter table profiles
  add column if not exists quiet_hours_enabled boolean not null default false,
  add column if not exists quiet_hours_start text not null default '23:00',
  add column if not exists quiet_hours_end text not null default '07:00';

alter table events
  add column if not exists reminder_24h_sent_at timestamptz,
  add column if not exists reminder_2h_sent_at timestamptz;

grant update (attachments, scheduled_for, published_at) on posts to authenticated;
grant update (alert_level) on club_members to authenticated;
grant update (quiet_hours_enabled, quiet_hours_start, quiet_hours_end) on profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Update list_visible_posts to include attachments & scheduling
-- (Non-managers only see published notices whose scheduled_for has passed.)
-- ---------------------------------------------------------------------------
drop function if exists list_visible_posts();
create or replace function list_visible_posts()
returns table (
  id uuid,
  club_id uuid,
  edition_id uuid,
  host_name text,
  host_slug text,
  author_name text,
  title text,
  body text,
  image_path text,
  attachments jsonb,
  audience text,
  is_pinned boolean,
  poll_question text,
  poll_options text[],
  scheduled_for timestamptz,
  published_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  deleted_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.club_id,
    p.edition_id,
    coalesce(c.name, 'Campus'),
    coalesce(c.slug, ''),
    coalesce(nullif(pr.full_name, ''), pr.enrolment_no, 'Coordinator'),
    p.title,
    p.body,
    p.image_path,
    coalesce(p.attachments, '[]'::jsonb),
    p.audience,
    p.is_pinned,
    p.poll_question,
    p.poll_options,
    p.scheduled_for,
    p.published_at,
    p.created_at,
    p.updated_at,
    p.deleted_at
  from posts p
  left join clubs c on c.id = p.club_id
  left join profiles pr on pr.id = p.author_id
  where p.deleted_at is null
    and (
      p.audience = 'public'
      or (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
    )
    and (
      p.scheduled_for is null
      or p.scheduled_for <= now()
      or p.published_at is not null
      or (p.club_id is not null and manages_club(p.club_id))
      or is_admin()
    )
  order by p.is_pinned desc, coalesce(p.published_at, p.created_at) desc;
$$;

grant execute on function list_visible_posts() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helper: Publish due scheduled notices and queue notifications
-- Respects per-club alert_level (all / pinned_only / muted)
-- ---------------------------------------------------------------------------
create or replace function public.publish_due_scheduled_posts()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post record;
  v_count int := 0;
begin
  for v_post in
    select p.id, p.club_id, p.title, p.is_pinned, c.name as club_name, c.slug as club_slug
    from posts p
    left join clubs c on c.id = p.club_id
    where p.deleted_at is null
      and p.scheduled_for is not null
      and p.scheduled_for <= now()
      and p.published_at is null
  loop
    update posts set published_at = now() where id = v_post.id;

    if v_post.club_id is not null then
      insert into notifications (user_id, title, body, url)
      select
        cm.user_id,
        coalesce(v_post.club_name, 'Club') || ': ' || v_post.title,
        'New scheduled notice published.',
        '/clubs/' || coalesce(v_post.club_slug, '')
      from club_members cm
      where cm.club_id = v_post.club_id
        and cm.status = 'approved'
        and cm.alert_level <> 'muted'
        and (cm.alert_level = 'all' or v_post.is_pinned = true);
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Helper: Queue 24h and 2h event reminders for active registrants
-- ---------------------------------------------------------------------------
create or replace function public.dispatch_event_reminders()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev record;
  v_sent int := 0;
  v_rows int := 0;
begin
  -- 24-hour reminders (window: 23h–25h before start)
  for v_ev in
    select id, title, venue, starts_at
    from events
    where status = 'published'
      and reminder_24h_sent_at is null
      and starts_at > now() + interval '22 hours'
      and starts_at <= now() + interval '25 hours'
  loop
    insert into notifications (user_id, title, body, url)
    select distinct
      r.user_id,
      'Tomorrow: ' || v_ev.title,
      'Starts in ~24 hours' || coalesce(' at ' || v_ev.venue, '') || '.',
      '/events/' || v_ev.id::text
    from registrations r
    where r.event_id = v_ev.id
      and r.status <> 'cancelled';
    get diagnostics v_rows = row_count;
    v_sent := v_sent + v_rows;
    update events set reminder_24h_sent_at = now() where id = v_ev.id;
  end loop;

  -- 2-hour reminders (window: 1h–2.5h before start)
  for v_ev in
    select id, title, venue, starts_at
    from events
    where status = 'published'
      and reminder_2h_sent_at is null
      and starts_at > now() + interval '45 minutes'
      and starts_at <= now() + interval '150 minutes'
  loop
    insert into notifications (user_id, title, body, url)
    select distinct
      r.user_id,
      'Starting soon: ' || v_ev.title,
      'Starts in ~2 hours' || coalesce(' at ' || v_ev.venue, '') || '. Open your ticket for entry.',
      '/events/' || v_ev.id::text
    from registrations r
    where r.event_id = v_ev.id
      and r.status <> 'cancelled';
    get diagnostics v_rows = row_count;
    v_sent := v_sent + v_rows;
    update events set reminder_2h_sent_at = now() where id = v_ev.id;
  end loop;

  return v_sent;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin-only health check RPC (booleans & counts ONLY — never secret values!)
-- ---------------------------------------------------------------------------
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

  if exists (select 1 from pg_tables where schemaname = 'vault' and tablename = 'decrypted_secrets') then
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

revoke execute on function
  public.publish_due_scheduled_posts(),
  public.dispatch_event_reminders(),
  public.get_system_health_admin()
from public, anon;

grant execute on function public.get_system_health_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Idempotent pg_cron registration (runs safely only if pg_cron is enabled)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobname) from cron.job where jobname in (
      'juet_publish_scheduled_notices',
      'juet_dispatch_event_reminders',
      'juet_retry_pending_pushes'
    );

    perform cron.schedule(
      'juet_publish_scheduled_notices',
      '*/5 * * * *',
      $job$select public.publish_due_scheduled_posts();$job$
    );

    perform cron.schedule(
      'juet_dispatch_event_reminders',
      '*/15 * * * *',
      $job$select public.dispatch_event_reminders();$job$
    );

    perform cron.schedule(
      'juet_retry_pending_pushes',
      '*/5 * * * *',
      $job$
        do $inner$
        declare v_secret text;
        begin
          if exists (select 1 from pg_extension where extname = 'pg_net')
             and exists (select 1 from pg_tables where schemaname = 'vault' and tablename = 'decrypted_secrets')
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
