-- JUET Connect — Phase 2 Migration 0002: RLS Policies, Auth Hook & Storage Rules

-- ---------------------------------------------------------------------------
-- Security helper functions
-- ---------------------------------------------------------------------------
create or replace function is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and not is_suspended
  );
$$;

create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin and not is_suspended from profiles where id = auth.uid()),
    false
  );
$$;

create or replace function manages_club(c uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select is_admin() or (
    is_active_user() and exists (
      select 1 from club_members
      where club_id = c
        and user_id = auth.uid()
        and role = 'coordinator'
        and status = 'approved'
    )
  );
$$;

create or replace function manages_edition(e uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select is_admin() or (
    is_active_user() and exists (
      select 1 from fest_organisers
      where edition_id = e and user_id = auth.uid()
    )
  );
$$;

create or replace function is_member(c uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select is_active_user() and exists (
    select 1 from club_members
    where club_id = c
      and user_id = auth.uid()
      and status = 'approved'
  );
$$;

create or replace function is_edition_registrant(e uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select is_active_user() and exists (
    select 1
    from registrations r
    join events ev on ev.id = r.event_id
    where ev.edition_id = e
      and r.user_id = auth.uid()
      and r.status in ('confirmed', 'under_review')
  );
$$;

create or replace function safe_uuid(raw text)
returns uuid
language plpgsql
immutable
as $$
begin
  return raw::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

revoke execute on function is_active_user(), is_admin(), manages_club(uuid), manages_edition(uuid), is_member(uuid), is_edition_registrant(uuid), safe_uuid(text) from public;
grant execute on function is_active_user(), is_admin(), manages_club(uuid), manages_edition(uuid), is_member(uuid), is_edition_registrant(uuid), safe_uuid(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table app_settings enable row level security;
alter table clubs enable row level security;
alter table club_members enable row level security;
alter table fests enable row level security;
alter table fest_editions enable row level security;
alter table fest_organisers enable row level security;
alter table events enable row level security;
alter table teams enable row level security;
alter table registrations enable row level security;
alter table team_payments enable row level security;
alter table posts enable row level security;
alter table notifications enable row level security;
alter table device_tokens enable row level security;
alter table reports enable row level security;
alter table audit_log enable row level security;

-- Revoke broad client write privileges; grant strictly what policies allow
revoke insert, update, delete on profiles, app_settings, clubs, club_members, fests, fest_editions,
  fest_organisers, events, teams, registrations, team_payments, posts, notifications, device_tokens,
  reports, audit_log from anon, authenticated;

-- profiles
create policy profiles_read on profiles for select
  using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update
  using (id = auth.uid() and is_active_user())
  with check (id = auth.uid() and is_active_user());
grant update (full_name, enrolment_no, branch, year, phone, onboarded) on profiles to authenticated;

-- app_settings
create policy app_settings_admin_all on app_settings for all
  using (is_admin()) with check (is_admin());
grant insert, update, delete on app_settings to authenticated;

-- clubs
create policy clubs_read on clubs for select
  using (is_active or is_admin() or manages_club(id));
create policy clubs_admin_insert on clubs for insert
  with check (is_admin());
create policy clubs_admin_delete on clubs for delete
  using (is_admin());
create policy clubs_manager_update on clubs for update
  using (manages_club(id))
  with check (manages_club(id));
grant insert, delete on clubs to authenticated;
grant update (name, category, summary, about, logo_path, join_policy) on clubs to authenticated;

-- club_members (writes go through RPCs; own `muted` toggle allowed)
create policy club_members_read on club_members for select
  using (user_id = auth.uid() or manages_club(club_id));
create policy club_members_mute_update on club_members for update
  using (user_id = auth.uid() and is_active_user())
  with check (user_id = auth.uid() and is_active_user());
grant update (muted) on club_members to authenticated;

-- fests
create policy fests_read on fests for select using (true);
create policy fests_admin_write on fests for all
  using (is_admin()) with check (is_admin());
grant insert, update, delete on fests to authenticated;

-- fest_editions (archived editions are read-only except for admin)
create policy fest_editions_read on fest_editions for select
  using (status <> 'draft' or manages_edition(id));
create policy fest_editions_admin_insert on fest_editions for insert
  with check (is_admin());
create policy fest_editions_admin_delete on fest_editions for delete
  using (is_admin());
create policy fest_editions_update on fest_editions for update
  using (is_admin() or (manages_edition(id) and status <> 'archived'))
  with check (is_admin() or (manages_edition(id) and status <> 'archived'));
grant insert, delete on fest_editions to authenticated;
grant update (theme_name, tagline, theme, banner_path, logo_path, venue, starts_on, ends_on, details, status) on fest_editions to authenticated;

-- fest_organisers
create policy fest_organisers_read on fest_organisers for select
  using (user_id = auth.uid() or manages_edition(edition_id));
create policy fest_organisers_admin_write on fest_organisers for all
  using (is_admin()) with check (is_admin());
grant insert, update, delete on fest_organisers to authenticated;

-- events (parent must be active/visible; internal members_only activities restricted to enrolled members, wing manager & admin; archived editions read-only except admin)
create policy events_read on events for select
  using (
    (
      status in ('published', 'cancelled')
      and (not members_only or (club_id is not null and is_member(club_id)))
      and (
        (club_id is not null and exists (select 1 from clubs c where c.id = club_id and c.is_active))
        or (edition_id is not null and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'draft'))
      )
    )
    or (club_id is not null and manages_club(club_id))
    or (edition_id is not null and manages_edition(edition_id))
  );

create policy events_write_insert on events for insert
  with check (
    (club_id is not null and manages_club(club_id))
    or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
  );

create policy events_write_update on events for update
  using (
    (club_id is not null and manages_club(club_id))
    or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
  )
  with check (
    (club_id is not null and manages_club(club_id))
    or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
  );

grant insert, update on events to authenticated;

-- teams (writes via RPC only)
create policy teams_read on teams for select
  using (
    exists (
      select 1 from registrations r
      where r.team_id = teams.id and r.user_id = auth.uid() and r.status <> 'cancelled'
    )
    or exists (
      select 1 from events ev
      where ev.id = teams.event_id
        and ((ev.club_id is not null and manages_club(ev.club_id)) or (ev.edition_id is not null and manages_edition(ev.edition_id)))
    )
  );

-- registrations (writes via RPC only)
create policy registrations_read on registrations for select
  using (
    user_id = auth.uid()
    or exists (
      select 1 from events ev
      where ev.id = registrations.event_id
        and ((ev.club_id is not null and manages_club(ev.club_id)) or (ev.edition_id is not null and manages_edition(ev.edition_id)))
    )
  );

-- team_payments (writes via RPC only; readable by team members, manager & admin)
create policy team_payments_read on team_payments for select
  using (
    is_admin()
    or exists (
      select 1 from registrations r
      where r.team_id = team_payments.team_id and r.user_id = auth.uid() and r.status <> 'cancelled'
    )
    or exists (
      select 1 from events ev
      where ev.id = team_payments.event_id
        and ((ev.club_id is not null and manages_club(ev.club_id)) or (ev.edition_id is not null and manages_edition(ev.edition_id)))
    )
  );

-- posts (soft-deleted posts readable by admin only; archived editions read-only)
create policy posts_read on posts for select
  using (
    (deleted_at is null or is_admin())
    and (
      (
        audience = 'public'
        and (
          (club_id is not null and exists (select 1 from clubs c where c.id = club_id and c.is_active))
          or (edition_id is not null and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'draft'))
        )
      )
      or (
        audience = 'members'
        and (
          (club_id is not null and (is_member(club_id) or manages_club(club_id)))
          or (edition_id is not null and (is_edition_registrant(edition_id) or manages_edition(edition_id)))
        )
      )
    )
  );

create policy posts_insert on posts for insert
  with check (
    author_id = auth.uid()
    and deleted_at is null
    and (
      (club_id is not null and manages_club(club_id))
      or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
    )
  );

create policy posts_update on posts for update
  using (
    deleted_at is null
    and (
      (club_id is not null and manages_club(club_id))
      or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
    )
  )
  with check (
    deleted_at is null
    and (
      (club_id is not null and manages_club(club_id))
      or (edition_id is not null and (is_admin() or (manages_edition(edition_id) and exists (select 1 from fest_editions fe where fe.id = edition_id and fe.status <> 'archived'))))
    )
  );

grant insert on posts to authenticated;
grant update (title, body, image_path, audience, updated_at) on posts to authenticated;

-- notifications
create policy notifications_read on notifications for select
  using (user_id = auth.uid());
create policy notifications_update_read on notifications for update
  using (user_id = auth.uid() and is_active_user())
  with check (user_id = auth.uid() and is_active_user());
grant update (read_at) on notifications to authenticated;

-- device_tokens
create policy device_tokens_own on device_tokens for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant insert, update, delete on device_tokens to authenticated;

-- reports
create policy reports_read on reports for select
  using (is_admin());
create policy reports_insert on reports for insert
  with check (is_active_user() and reporter_id = auth.uid());
create policy reports_admin_update on reports for update
  using (is_admin()) with check (is_admin());
grant insert on reports to authenticated;
grant update (resolved, resolved_by, resolved_at) on reports to authenticated;

-- audit_log
create policy audit_log_read on audit_log for select
  using (is_admin());

-- ---------------------------------------------------------------------------
-- Auth triggers & Before User Created hook (PRD A1, A6)
-- ---------------------------------------------------------------------------
create or replace function handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  email_lower text := lower(coalesce(new.email, ''));
  suggested_enrolment text := null;
begin
  if email_lower like '%@juetguna.in' then
    suggested_enrolment := upper(split_part(email_lower, '@', 1));
  end if;

  insert into public.profiles (id, email, full_name, enrolment_no)
  values (
    new.id,
    email_lower,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    suggested_enrolment
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_auth_user();

-- Supabase Before User Created Auth Hook:
-- Rejects public email/password signups and disallowed email domains while
-- allowlisting admin-created Play review accounts.
create or replace function before_user_created_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text := lower(coalesce(event -> 'user' ->> 'email', ''));
  email_domain text := split_part(user_email, '@', 2);
  provider text := lower(coalesce(event -> 'user' -> 'app_metadata' ->> 'provider', ''));
  allowed_domains text[];
  review_emails text[];
begin
  select allowed_email_domains, review_account_emails
    into allowed_domains, review_emails
  from public.app_settings
  where id = 1;

  if user_email = any(coalesce(review_emails, '{}')) then
    return '{}'::jsonb;
  end if;

  if provider = 'email' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'message', 'Please sign in with Google. Email sign-up is disabled.',
        'http_code', 403
      )
    );
  end if;

  if coalesce(array_length(allowed_domains, 1), 0) > 0
     and not (email_domain = any(allowed_domains)) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'message', 'Sign-in is restricted to approved college email domains.',
        'http_code', 403
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

revoke execute on function before_user_created_hook(jsonb) from public, anon, authenticated;
grant execute on function before_user_created_hook(jsonb) to supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- Storage buckets & policies (`media` public, `private-media` private)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 1048576, array['image/webp', 'image/png', 'image/jpeg']),
  ('private-media', 'private-media', false, 1048576, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy media_public_read on storage.objects for select
  using (bucket_id = 'media');

create policy media_manager_write on storage.objects for insert
  with check (
    bucket_id = 'media'
    and (
      (split_part(name, '/', 1) = 'clubs' and safe_uuid(split_part(name, '/', 2)) is not null and manages_club(safe_uuid(split_part(name, '/', 2))))
      or (split_part(name, '/', 1) = 'editions' and safe_uuid(split_part(name, '/', 2)) is not null and manages_edition(safe_uuid(split_part(name, '/', 2))))
      or (
        split_part(name, '/', 1) = 'events'
        and safe_uuid(split_part(name, '/', 2)) is not null
        and exists (
          select 1 from events ev
          where ev.id = safe_uuid(split_part(name, '/', 2))
            and ((ev.club_id is not null and manages_club(ev.club_id)) or (ev.edition_id is not null and manages_edition(ev.edition_id)))
        )
      )
    )
  );

create policy private_media_member_read on storage.objects for select
  using (
    bucket_id = 'private-media'
    and split_part(name, '/', 1) = 'posts'
    and safe_uuid(split_part(name, '/', 2)) is not null
    and exists (
      select 1 from posts p
      where p.id = safe_uuid(split_part(name, '/', 2))
        and (p.deleted_at is null or is_admin())
        and (
          (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
          or (p.edition_id is not null and (is_edition_registrant(p.edition_id) or manages_edition(p.edition_id)))
        )
    )
  );
