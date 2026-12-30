-- JUET Connect — Migration 0010: Seed Standalone Annual Events & Safe Push Wakeup Hook
-- Idempotent: safe to run multiple times without duplicating rows.

insert into events (
  club_id, edition_id, kind, title, description, sub_club, venue,
  starts_at, ends_at, reg_opens_at, reg_closes_at,
  capacity, team_min, team_max, fee_paise, fee_basis, upi_id, upi_payee_name,
  members_only, status
)
select
  c.id, null, 'event', 'Cine Sanskriti 2027',
  'Upcoming annual standalone event by JYC Media Wing (@_media_wing_). Expected ~Jan 31, 2027 (based on 2026 edition: Jan 31, 2026). Theme and schedule are not decided yet.',
  null, 'Nehru Plaza (expected)',
  '2027-01-31T12:30:00Z'::timestamptz, '2027-01-31T15:30:00Z'::timestamptz,
  '2027-01-10T04:30:00Z'::timestamptz, '2027-01-31T12:00:00Z'::timestamptz,
  null, 1, 1, 0, 'person', null, null, false, 'published'
from clubs c
where c.slug = 'jyc-media'
  and not exists (select 1 from events e where e.title = 'Cine Sanskriti 2027');

insert into events (
  club_id, edition_id, kind, title, description, sub_club, venue,
  starts_at, ends_at, reg_opens_at, reg_closes_at,
  capacity, team_min, team_max, fee_paise, fee_basis, upi_id, upi_payee_name,
  members_only, status
)
select
  c.id, null, 'event', 'Cine Sanskriti (2026)',
  'A night scripted by Bollywood — separate standalone cinema & cultural evening presented by JUET Youth Club Media Wing (@_media_wing_) at Nehru Plaza. Concluded Jan 31, 2026.',
  null, 'Nehru Plaza',
  '2026-01-31T12:30:00Z'::timestamptz, '2026-01-31T15:30:00Z'::timestamptz,
  '2026-01-20T04:30:00Z'::timestamptz, '2026-01-31T12:00:00Z'::timestamptz,
  null, 1, 1, 0, 'person', null, null, false, 'published'
from clubs c
where c.slug = 'jyc-media'
  and not exists (select 1 from events e where e.title = 'Cine Sanskriti (2026)');

insert into events (
  club_id, edition_id, kind, title, description, sub_club, venue,
  starts_at, ends_at, reg_opens_at, reg_closes_at,
  capacity, team_min, team_max, fee_paise, fee_basis, upi_id, upi_payee_name,
  members_only, status
)
select
  c.id, null, 'event', 'Musical Night 2027',
  'Annual live evening organised by the Music Wing (@music.juet) where club members perform on stage around D''Equinox. Expected ~Feb 2027. Theme and line-up not decided yet.',
  'Music Wing', 'OAT / Main Auditorium (expected)',
  '2027-02-20T12:30:00Z'::timestamptz, '2027-02-20T16:30:00Z'::timestamptz,
  '2027-02-01T04:30:00Z'::timestamptz, '2027-02-20T12:00:00Z'::timestamptz,
  null, 1, 1, 0, 'person', null, null, false, 'published'
from clubs c
where c.slug = 'jyc-cultural'
  and not exists (select 1 from events e where e.title = 'Musical Night 2027');

insert into events (
  club_id, edition_id, kind, title, description, sub_club, venue,
  starts_at, ends_at, reg_opens_at, reg_closes_at,
  capacity, team_min, team_max, fee_paise, fee_basis, upi_id, upi_payee_name,
  members_only, status
)
select
  c.id, null, 'event', 'Cultural Night 2027',
  'Annual themed cultural evening organised by JYC Arts & Events Wing (@ane_juet), held after Navratri and before Diwali (~late Oct 2027). Theme and schedule are not decided yet.',
  null, 'OAT / Main Auditorium (expected)',
  '2027-10-20T12:30:00Z'::timestamptz, '2027-10-20T16:30:00Z'::timestamptz,
  '2027-10-01T04:30:00Z'::timestamptz, '2027-10-20T12:00:00Z'::timestamptz,
  null, 1, 1, 0, 'person', null, null, false, 'published'
from clubs c
where c.slug = 'jyc-arts-events'
  and not exists (select 1 from events e where e.title = 'Cultural Night 2027');

-- Safe statement-level push webhook trigger helper.
-- Calls send-push Edge Function only if pg_net extension and vault secret 'push_webhook_secret' exist.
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
     and exists (select 1 from pg_tables where schemaname = 'vault' and tablename = 'decrypted_secrets') then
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

drop trigger if exists trg_notifications_push_wakeup on public.notifications;
create trigger trg_notifications_push_wakeup
after insert on public.notifications
for each statement execute function public.trigger_send_push_safe();
