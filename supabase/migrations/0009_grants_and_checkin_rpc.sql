-- JUET Connect — Migration 0009: Missing Grants, Private-Media Write Policy,
-- Attendance Check-In RPC, Role Request Approval RPC, and Safe Display RPCs.

-- ---------------------------------------------------------------------------
-- Missing column & table grants
-- ---------------------------------------------------------------------------
grant update (is_pinned, poll_question, poll_options) on posts to authenticated;
grant select, insert, update on post_poll_votes to authenticated;
grant select, insert, update on role_requests to authenticated;

-- Allow club managers to upload members-only notice photos into private-media/posts/<post_id>/...
drop policy if exists private_media_manager_write on storage.objects;
create policy private_media_manager_write on storage.objects for insert
  with check (
    bucket_id = 'private-media'
    and split_part(name, '/', 1) = 'posts'
    and safe_uuid(split_part(name, '/', 2)) is not null
    and exists (
      select 1 from posts p
      where p.id = safe_uuid(split_part(name, '/', 2))
        and p.deleted_at is null
        and (
          (p.club_id is not null and manages_club(p.club_id))
          or (p.edition_id is not null and manages_edition(p.edition_id))
        )
    )
  );

-- Also allow club managers to upload notice/event images under clubs/<club_id>/...
drop policy if exists private_media_club_write on storage.objects;
create policy private_media_club_write on storage.objects for insert
  with check (
    bucket_id = 'private-media'
    and split_part(name, '/', 1) = 'clubs'
    and safe_uuid(split_part(name, '/', 2)) is not null
    and manages_club(safe_uuid(split_part(name, '/', 2)))
  );

-- Allow club/edition managers to update their own uploaded objects if needed
drop policy if exists media_manager_update on storage.objects;
create policy media_manager_update on storage.objects for update
  using (
    bucket_id = 'media'
    and (
      (split_part(name, '/', 1) = 'clubs' and safe_uuid(split_part(name, '/', 2)) is not null and manages_club(safe_uuid(split_part(name, '/', 2))))
      or (split_part(name, '/', 1) = 'editions' and safe_uuid(split_part(name, '/', 2)) is not null and manages_edition(safe_uuid(split_part(name, '/', 2))))
    )
  );

-- ---------------------------------------------------------------------------
-- Toggle attendance check-in RPC (organiser / coordinator / admin only)
-- ---------------------------------------------------------------------------
create or replace function toggle_check_in(p_registration_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg registrations;
  v_event events;
  v_next timestamptz;
begin
  perform assert_active_user();

  select * into v_reg from registrations where id = p_registration_id;
  if not found then
    raise exception 'REGISTRATION_NOT_FOUND';
  end if;

  select * into v_event from events where id = v_reg.event_id;
  if not (
    (v_event.club_id is not null and manages_club(v_event.club_id))
    or (v_event.edition_id is not null and manages_edition(v_event.edition_id))
  ) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  v_next := case when v_reg.checked_in_at is null then now() else null end;

  update registrations
  set checked_in_at = v_next
  where id = p_registration_id;

  return v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Decide role verification request RPC (admin only)
-- ---------------------------------------------------------------------------
create or replace function decide_role_request(p_request_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := assert_active_user();
  v_req role_requests;
begin
  if not is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;

  select * into v_req from role_requests where id = p_request_id;
  if not found then
    raise exception 'ROLE_REQUEST_NOT_FOUND';
  end if;

  update role_requests
  set status = case when p_approve then 'approved' else 'declined' end,
      reviewed_at = now(),
      reviewed_by = v_admin
  where id = p_request_id;

  if p_approve and v_req.requested_role = 'coordinator' and v_req.club_id is not null then
    insert into club_members (club_id, user_id, role, status)
    values (v_req.club_id, v_req.user_id, 'coordinator', 'approved')
    on conflict (club_id, user_id) do update
      set role = 'coordinator', status = 'approved';
  elsif p_approve and v_req.requested_role = 'organiser' and v_req.edition_id is not null then
    insert into fest_organisers (edition_id, user_id)
    values (v_req.edition_id, v_req.user_id)
    on conflict (edition_id, user_id) do nothing;
  end if;

  insert into audit_log (actor_id, action, target)
  values (
    v_admin,
    case when p_approve then 'approved_' || v_req.requested_role else 'declined_' || v_req.requested_role end,
    v_req.id::text
  );

  insert into notifications (user_id, title, body, url)
  values (
    v_req.user_id,
    case when p_approve then 'Role request approved' else 'Role request declined' end,
    case
      when p_approve then 'Your ' || v_req.requested_role || ' access is now active.'
      else 'Your ' || v_req.requested_role || ' request was not approved by admin.'
    end,
    '/me'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Remind unread club members RPC (club manager only)
-- ---------------------------------------------------------------------------
create or replace function remind_unread_members(p_post_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post posts;
  v_club_name text;
  v_club_slug text;
  v_inserted int := 0;
begin
  perform assert_active_user();

  select * into v_post from posts where id = p_post_id and deleted_at is null;
  if not found or v_post.club_id is null then
    raise exception 'POST_NOT_FOUND';
  end if;

  if not manages_club(v_post.club_id) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  select name, slug into v_club_name, v_club_slug from clubs where id = v_post.club_id;

  insert into notifications (user_id, title, body, url)
  select
    cm.user_id,
    'Reminder: ' || v_post.title,
    v_club_name || ' asked unread members to review and confirm this notice.',
    '/clubs/' || v_club_slug
  from club_members cm
  where cm.club_id = v_post.club_id
    and cm.status = 'approved'
    and not exists (
      select 1 from post_reads pr
      where pr.post_id = p_post_id and pr.user_id = cm.user_id
    );

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

-- ---------------------------------------------------------------------------
-- Safe public/authenticated read helpers (no private phone/email leaks)
-- ---------------------------------------------------------------------------
create or replace function event_registration_counts()
returns table (event_id uuid, registered_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select r.event_id, count(*)::bigint as registered_count
  from registrations r
  join events e on e.id = r.event_id
  where r.status <> 'cancelled'
    and e.status <> 'draft'
  group by r.event_id;
$$;

create or replace function list_post_reads(p_post_id uuid)
returns table (post_id uuid, user_id uuid, user_name text, read_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_post posts;
begin
  select * into v_post from posts where id = p_post_id and deleted_at is null;
  if not found then
    return;
  end if;

  return query
  select pr.post_id, pr.user_id, coalesce(nullif(p.full_name, ''), p.enrolment_no, 'Student'), pr.read_at
  from post_reads pr
  join profiles p on p.id = pr.user_id
  where pr.post_id = p_post_id
    and (
      pr.user_id = auth.uid()
      or is_admin()
      or (v_post.club_id is not null and manages_club(v_post.club_id))
    )
  order by pr.read_at desc;
end;
$$;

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
  audience text,
  is_pinned boolean,
  poll_question text,
  poll_options text[],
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
    p.audience,
    p.is_pinned,
    p.poll_question,
    p.poll_options,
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
  order by p.is_pinned desc, p.created_at desc;
$$;

create or replace function list_visible_replies()
returns table (
  id uuid,
  post_id uuid,
  author_id uuid,
  author_name text,
  author_role text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.post_id,
    r.author_id,
    coalesce(nullif(pr.full_name, ''), pr.enrolment_no, 'Student'),
    case
      when pr.is_admin then 'admin'
      when exists (
        select 1 from club_members cm
        where cm.club_id = p.club_id and cm.user_id = r.author_id and cm.role = 'coordinator' and cm.status = 'approved'
      ) then 'coordinator'
      else 'student'
    end,
    r.body,
    r.created_at
  from post_replies r
  join posts p on p.id = r.post_id
  left join profiles pr on pr.id = r.author_id
  where r.deleted_at is null
    and p.deleted_at is null
    and (
      p.audience = 'public'
      or (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
    )
  order by r.created_at asc;
$$;

create or replace function list_club_members(p_club_id uuid)
returns table (
  club_id uuid,
  user_id uuid,
  user_name text,
  enrolment_no text,
  branch text,
  year int,
  role text,
  status text,
  muted boolean,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not manages_club(p_club_id) then
    return;
  end if;

  return query
  select
    cm.club_id,
    cm.user_id,
    coalesce(nullif(p.full_name, ''), p.enrolment_no, 'Student'),
    p.enrolment_no,
    p.branch,
    p.year,
    cm.role,
    cm.status,
    cm.muted,
    cm.joined_at
  from club_members cm
  join profiles p on p.id = cm.user_id
  where cm.club_id = p_club_id
  order by cm.joined_at desc;
end;
$$;

create or replace function list_role_requests_admin()
returns table (
  id uuid,
  user_id uuid,
  user_name text,
  email text,
  enrolment_no text,
  requested_role text,
  club_id uuid,
  edition_id uuid,
  target_name text,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    return;
  end if;

  return query
  select
    rr.id,
    rr.user_id,
    coalesce(nullif(p.full_name, ''), p.enrolment_no, p.email),
    p.email,
    p.enrolment_no,
    rr.requested_role,
    rr.club_id,
    rr.edition_id,
    coalesce(c.name, f.name || ' ' || fe.year::text, 'Target'),
    rr.status,
    rr.created_at
  from role_requests rr
  join profiles p on p.id = rr.user_id
  left join clubs c on c.id = rr.club_id
  left join fest_editions fe on fe.id = rr.edition_id
  left join fests f on f.id = fe.fest_id
  order by rr.created_at desc;
end;
$$;

-- Allow club_members self-reads & mute toggle
drop policy if exists club_members_update_own_mute on club_members;
create policy club_members_update_own_mute on club_members for update
  using (user_id = auth.uid() and is_active_user())
  with check (user_id = auth.uid() and is_active_user());
grant update (muted) on club_members to authenticated;

-- Strict RPC execute permissions
revoke execute on function
  toggle_check_in(uuid),
  decide_role_request(uuid, boolean),
  remind_unread_members(uuid),
  list_post_reads(uuid),
  list_club_members(uuid),
  list_role_requests_admin()
from public, anon;

grant execute on function
  event_registration_counts(),
  list_visible_posts(),
  list_visible_replies()
to anon, authenticated;

grant execute on function
  toggle_check_in(uuid),
  decide_role_request(uuid, boolean),
  remind_unread_members(uuid),
  list_post_reads(uuid),
  list_club_members(uuid),
  list_role_requests_admin()
to authenticated;

-- Enable Supabase Realtime on notice feed tables (idempotent)
do $$
begin
  alter publication supabase_realtime add table posts;
exception when duplicate_object or undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table post_replies;
exception when duplicate_object or undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table post_reads;
exception when duplicate_object or undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table post_poll_votes;
exception when duplicate_object or undefined_object then null;
end $$;
