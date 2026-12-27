-- JUET Connect — Phase 2 Migration 0003: Security-Definer RPCs, Push Wakeup & Cron Jobs

-- ---------------------------------------------------------------------------
-- Helper: ensure caller is active
-- ---------------------------------------------------------------------------
create or replace function assert_active_user()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from profiles where id = uid and not is_suspended) then
    raise exception 'ACTIVE_USER_REQUIRED' using errcode = '42501';
  end if;
  return uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Club membership RPCs
-- ---------------------------------------------------------------------------
create or replace function join_club(p_club_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_policy text;
  v_status text;
begin
  select join_policy into v_policy from clubs where id = p_club_id and is_active;
  if not found then
    raise exception 'CLUB_NOT_FOUND';
  end if;

  v_status := case when v_policy = 'open' then 'approved' else 'pending' end;

  insert into club_members (club_id, user_id, role, status)
  values (p_club_id, uid, 'member', v_status)
  on conflict (club_id, user_id) do nothing;

  return v_status;
end;
$$;

create or replace function leave_club(p_club_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_role text;
  v_coord_count int;
begin
  select role into v_role from club_members where club_id = p_club_id and user_id = uid;
  if not found then
    return;
  end if;

  if v_role = 'coordinator' then
    select count(*) into v_coord_count
    from club_members
    where club_id = p_club_id and role = 'coordinator' and status = 'approved';
    if v_coord_count <= 1 then
      raise exception 'LAST_COORDINATOR_CANNOT_LEAVE';
    end if;
  end if;

  delete from club_members where club_id = p_club_id and user_id = uid;
end;
$$;

create or replace function decide_member(p_club_id uuid, p_user_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not manages_club(p_club_id) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if p_approve then
    update club_members set status = 'approved'
    where club_id = p_club_id and user_id = p_user_id;
  else
    delete from club_members
    where club_id = p_club_id and user_id = p_user_id and role <> 'coordinator';
  end if;
end;
$$;

create or replace function set_coordinator(p_club_id uuid, p_user_id uuid, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not manages_club(p_club_id) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if not p_enabled and not is_admin() then
    raise exception 'ONLY_ADMIN_CAN_REMOVE_COORDINATOR' using errcode = '42501';
  end if;

  update club_members
  set role = case when p_enabled then 'coordinator' else 'member' end,
      status = 'approved'
  where club_id = p_club_id and user_id = p_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Soft delete post RPC (avoids Postgres SELECT-policy trap on UPDATE)
-- ---------------------------------------------------------------------------
create or replace function delete_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post posts;
begin
  perform assert_active_user();
  select * into v_post from posts where id = p_post_id and deleted_at is null;
  if not found then
    raise exception 'POST_NOT_FOUND';
  end if;

  if not (
    (v_post.club_id is not null and manages_club(v_post.club_id))
    or (v_post.edition_id is not null and (is_admin() or (manages_edition(v_post.edition_id) and exists (select 1 from fest_editions fe where fe.id = v_post.edition_id and fe.status <> 'archived'))))
  ) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  update posts set deleted_at = now() where id = p_post_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Event registration & team RPCs
-- ---------------------------------------------------------------------------
create or replace function seats_left(p_event_id uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select case
    when e.capacity is null then null
    else greatest(
      0,
      e.capacity - (
        select count(*)::int from registrations r
        where r.event_id = e.id and r.status in ('awaiting_payment', 'under_review', 'confirmed')
      )
    )
  end
  from events e
  where e.id = p_event_id
    and (
      e.status in ('published', 'cancelled')
      or (e.club_id is not null and manages_club(e.club_id))
      or (e.edition_id is not null and manages_edition(e.edition_id))
    );
$$;

create or replace function my_teammates(p_event_id uuid)
returns table (full_name text, branch text, year int, is_leader boolean)
language sql
stable
security definer
set search_path = public
as $$
  select p.full_name, p.branch, p.year, (t.leader_id = p.id) as is_leader
  from registrations me
  join teams t on t.id = me.team_id
  join registrations mate on mate.team_id = t.id and mate.status <> 'cancelled'
  join profiles p on p.id = mate.user_id
  where me.event_id = p_event_id
    and me.user_id = auth.uid()
    and me.status <> 'cancelled';
$$;

create or replace function register(
  p_event_id uuid,
  p_answers jsonb default '{}'::jsonb,
  p_team_name text default null,
  p_join_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_event events;
  v_active_count int;
  v_team_id uuid := null;
  v_team_size int;
  v_team_payment team_payments;
  v_status text;
  v_expires timestamptz := null;
  v_reg_id uuid;
  v_q jsonb;
  v_qid text;
  v_val jsonb;
begin
  -- Serialize seat allocation on this event row
  select * into v_event from events where id = p_event_id for update;
  if not found or v_event.status <> 'published' then
    raise exception 'EVENT_NOT_OPEN';
  end if;

  if now() < v_event.reg_opens_at or now() > v_event.reg_closes_at then
    raise exception 'REGISTRATION_WINDOW_CLOSED';
  end if;

  if v_event.members_only and not is_member(v_event.club_id) then
    raise exception 'MEMBERS_ONLY_EVENT';
  end if;

  if exists (
    select 1 from registrations
    where event_id = p_event_id and user_id = uid and status <> 'cancelled'
  ) then
    raise exception 'ALREADY_REGISTERED';
  end if;

  -- Validate custom questions schema [{id, type, label, required, options?, maxLength?}]
  for v_q in select * from jsonb_array_elements(v_event.questions)
  loop
    v_qid := v_q ->> 'id';
    v_val := p_answers -> v_qid;
    if coalesce((v_q ->> 'required')::boolean, false) then
      if v_val is null or v_val = 'null'::jsonb or (v_q ->> 'type' = 'checkbox' and v_val <> 'true'::jsonb)
         or (v_q ->> 'type' <> 'checkbox' and trim(v_val #>> '{}') = '') then
        raise exception 'REQUIRED_QUESTION_MISSING:%', v_qid;
      end if;
    end if;
  end loop;

  -- Seat limit check
  if v_event.capacity is not null then
    select count(*) into v_active_count
    from registrations
    where event_id = p_event_id and status in ('awaiting_payment', 'under_review', 'confirmed');
    if v_active_count >= v_event.capacity then
      raise exception 'EVENT_FULL';
    end if;
  end if;

  v_status := case when v_event.fee_paise > 0 then 'awaiting_payment' else 'confirmed' end;
  if v_status = 'awaiting_payment' then
    v_expires := now() + interval '24 hours';
  end if;

  -- Team handling
  if v_event.team_max > 1 then
    if nullif(trim(coalesce(p_join_code, '')), '') is not null then
      select id into v_team_id from teams
      where event_id = p_event_id and lower(join_code) = lower(trim(p_join_code));
      if v_team_id is null then
        raise exception 'INVALID_JOIN_CODE';
      end if;

      select count(*) into v_team_size from registrations
      where team_id = v_team_id and status <> 'cancelled';
      if v_team_size >= v_event.team_max then
        raise exception 'TEAM_FULL';
      end if;

      if v_event.fee_basis = 'team' and v_event.fee_paise > 0 then
        select * into v_team_payment from team_payments where team_id = v_team_id;
        if found then
          if v_team_payment.status = 'confirmed' then
            v_status := 'confirmed';
            v_expires := null;
          elsif v_team_payment.status = 'under_review' then
            v_status := 'under_review';
            v_expires := null;
          else
            v_expires := v_team_payment.expires_at;
          end if;
        end if;
      end if;
    else
      if nullif(trim(coalesce(p_team_name, '')), '') is null then
        raise exception 'TEAM_NAME_REQUIRED';
      end if;

      insert into teams (event_id, name, leader_id)
      values (p_event_id, trim(p_team_name), uid)
      returning id into v_team_id;

      if v_event.fee_basis = 'team' and v_event.fee_paise > 0 then
        insert into team_payments (team_id, event_id, amount_paise, status, expires_at)
        values (v_team_id, p_event_id, v_event.fee_paise, 'awaiting_payment', v_expires);
      end if;
    end if;
  end if;

  -- Insert or cleanly revive a previously cancelled registration
  insert into registrations (
    event_id, user_id, team_id, answers, status, utr, reject_reason,
    expires_at, reviewed_by, reviewed_at, created_at
  )
  values (
    p_event_id, uid, v_team_id, coalesce(p_answers, '{}'::jsonb), v_status, null, null,
    v_expires, null, null, now()
  )
  on conflict (event_id, user_id) do update set
    team_id = excluded.team_id,
    answers = excluded.answers,
    status = excluded.status,
    utr = null,
    reject_reason = null,
    expires_at = excluded.expires_at,
    reviewed_by = null,
    reviewed_at = null,
    created_at = now()
  returning id into v_reg_id;

  return v_reg_id;
end;
$$;

create or replace function cancel_registration(p_registration_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_reg registrations;
  v_event events;
  v_is_mgr boolean;
  v_new_leader uuid;
begin
  select * into v_reg from registrations where id = p_registration_id;
  if not found then
    raise exception 'REGISTRATION_NOT_FOUND';
  end if;

  select * into v_event from events where id = v_reg.event_id;
  v_is_mgr := (v_event.club_id is not null and manages_club(v_event.club_id))
    or (v_event.edition_id is not null and manages_edition(v_event.edition_id));

  if v_reg.user_id <> uid and not v_is_mgr then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if not v_is_mgr then
    if now() > v_event.reg_closes_at then
      raise exception 'REGISTRATION_WINDOW_CLOSED';
    end if;
    if v_reg.status = 'under_review' then
      raise exception 'PAYMENT_UNDER_REVIEW_CONTACT_ORGANISER';
    end if;
    if v_reg.status = 'confirmed' and v_event.fee_paise > 0 then
      raise exception 'PAID_REGISTRATION_CONTACT_ORGANISER';
    end if;
  end if;

  update registrations set status = 'cancelled', expires_at = null where id = p_registration_id;

  -- Hand off team leadership if leader left
  if v_reg.team_id is not null then
    if exists (select 1 from teams where id = v_reg.team_id and leader_id = v_reg.user_id) then
      select user_id into v_new_leader
      from registrations
      where team_id = v_reg.team_id and status <> 'cancelled' and user_id <> v_reg.user_id
      order by created_at asc
      limit 1;

      update teams set leader_id = v_new_leader where id = v_reg.team_id;
    end if;
  end if;
end;
$$;

create or replace function submit_utr(p_registration_id uuid, p_raw_utr text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_reg registrations;
  v_event events;
  v_utr text := upper(regexp_replace(coalesce(p_raw_utr, ''), '\s+', '', 'g'));
  v_team_size int;
  v_active_count int;
begin
  if char_length(v_utr) < 8 then
    raise exception 'INVALID_UTR';
  end if;

  select * into v_reg from registrations where id = p_registration_id;
  if not found or v_reg.user_id <> uid then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if v_reg.status not in ('awaiting_payment', 'rejected') then
    raise exception 'PAYMENT_NOT_PENDING';
  end if;

  select * into v_event from events where id = v_reg.event_id for update;

  if v_event.fee_basis = 'team' and v_reg.team_id is not null then
    if not exists (select 1 from teams where id = v_reg.team_id and leader_id = uid) then
      raise exception 'ONLY_TEAM_LEADER_PAYS';
    end if;

    -- Re-check full-team capacity if resubmitting after rejection
    if v_reg.status = 'rejected' and v_event.capacity is not null then
      select count(*) into v_team_size from registrations where team_id = v_reg.team_id and status <> 'cancelled';
      select count(*) into v_active_count from registrations where event_id = v_event.id and status in ('awaiting_payment', 'under_review', 'confirmed');
      if v_active_count + v_team_size > v_event.capacity then
        raise exception 'EVENT_FULL_FOR_TEAM';
      end if;
    end if;

    update team_payments
    set utr = v_utr, status = 'under_review', reject_reason = null, expires_at = null, updated_at = now()
    where team_id = v_reg.team_id;

    update registrations
    set utr = v_utr, status = 'under_review', reject_reason = null, expires_at = null
    where team_id = v_reg.team_id and status <> 'cancelled';
  else
    if v_reg.status = 'rejected' and v_event.capacity is not null then
      select count(*) into v_active_count from registrations where event_id = v_event.id and status in ('awaiting_payment', 'under_review', 'confirmed');
      if v_active_count >= v_event.capacity then
        raise exception 'EVENT_FULL';
      end if;
    end if;

    update registrations
    set utr = v_utr, status = 'under_review', reject_reason = null, expires_at = null
    where id = p_registration_id;
  end if;
end;
$$;

create or replace function review_payment(p_registration_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
  v_reg registrations;
  v_event events;
  v_next text := case when p_approve then 'confirmed' else 'rejected' end;
  v_reason text := case when p_approve then null else coalesce(nullif(trim(p_reason), ''), 'Payment could not be verified.') end;
begin
  select * into v_reg from registrations where id = p_registration_id;
  if not found then
    raise exception 'REGISTRATION_NOT_FOUND';
  end if;

  select * into v_event from events where id = v_reg.event_id;
  if not ((v_event.club_id is not null and manages_club(v_event.club_id)) or (v_event.edition_id is not null and manages_edition(v_event.edition_id))) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if v_event.fee_basis = 'team' and v_reg.team_id is not null then
    update team_payments
    set status = v_next, reject_reason = v_reason, reviewed_by = uid, reviewed_at = now(), updated_at = now()
    where team_id = v_reg.team_id;

    update registrations
    set status = v_next, reject_reason = v_reason, reviewed_by = uid, reviewed_at = now(), expires_at = null
    where team_id = v_reg.team_id and status <> 'cancelled';
  else
    update registrations
    set status = v_next, reject_reason = v_reason, reviewed_by = uid, reviewed_at = now(), expires_at = null
    where id = p_registration_id;
  end if;

  insert into audit_log (actor_id, action, target)
  values (uid, case when p_approve then 'approved_payment' else 'rejected_payment' end, p_registration_id::text);
end;
$$;

create or replace function event_registrants(p_event_id uuid)
returns table (
  registration_id uuid,
  full_name text,
  enrolment_no text,
  branch text,
  year int,
  email text,
  phone text,
  answers jsonb,
  team_name text,
  is_leader boolean,
  team_below_min boolean,
  utr text,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_event events;
begin
  select * into v_event from events where id = p_event_id;
  if not found then
    raise exception 'EVENT_NOT_FOUND';
  end if;
  if not ((v_event.club_id is not null and manages_club(v_event.club_id)) or (v_event.edition_id is not null and manages_edition(v_event.edition_id))) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  return query
  select
    r.id,
    p.full_name,
    p.enrolment_no,
    p.branch,
    p.year,
    p.email,
    p.phone,
    r.answers,
    t.name,
    coalesce(t.leader_id = r.user_id, false),
    coalesce(
      t.id is not null and (
        select count(*) from registrations tr
        where tr.team_id = t.id and tr.status <> 'cancelled'
      ) < v_event.team_min,
      false
    ),
    r.utr,
    r.status,
    r.created_at
  from registrations r
  join profiles p on p.id = r.user_id
  left join teams t on t.id = r.team_id
  where r.event_id = p_event_id
  order by r.created_at desc;
end;
$$;

create or replace function register_device(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := assert_active_user();
begin
  insert into device_tokens (token, user_id, updated_at)
  values (p_token, uid, now())
  on conflict (token) do update set user_id = uid, updated_at = now();
end;
$$;

-- Server-side push claiming helper (service_role only)
create or replace function claim_pending_notifications(p_limit int default 50)
returns setof notifications
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with picked as (
    select id from notifications
    where pushed_at is null
      and (claimed_at is null or claimed_at < now() - interval '2 minutes')
    order by created_at asc
    limit p_limit
    for update skip locked
  )
  update notifications n
  set claimed_at = now()
  from picked
  where n.id = picked.id
  returning n.*;
end;
$$;

-- Strict execution grants
revoke execute on function assert_active_user() from public, anon, authenticated;
revoke execute on function claim_pending_notifications(int) from public, anon, authenticated;
grant execute on function claim_pending_notifications(int) to service_role;

revoke execute on function join_club(uuid), leave_club(uuid), decide_member(uuid, uuid, boolean),
  set_coordinator(uuid, uuid, boolean), delete_post(uuid), seats_left(uuid), my_teammates(uuid),
  register(uuid, jsonb, text, text), cancel_registration(uuid), submit_utr(uuid, text),
  review_payment(uuid, boolean, text), event_registrants(uuid), register_device(text)
from public, anon;

grant execute on function seats_left(uuid) to anon, authenticated;
grant execute on function join_club(uuid), leave_club(uuid), decide_member(uuid, uuid, boolean),
  set_coordinator(uuid, uuid, boolean), delete_post(uuid), my_teammates(uuid),
  register(uuid, jsonb, text, text), cancel_registration(uuid), submit_utr(uuid, text),
  review_payment(uuid, boolean, text), event_registrants(uuid), register_device(text)
to authenticated;
