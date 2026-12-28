-- Role verification requests (coordinator for a club/wing, organiser for a fest edition).
-- Users can submit and read only their own requests; only admins can approve or decline.

create table role_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  requested_role text not null check (requested_role in ('coordinator', 'organiser')),
  club_id uuid references clubs on delete cascade,
  edition_id uuid references fest_editions on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references profiles on delete set null,
  check (
    (requested_role = 'coordinator' and club_id is not null and edition_id is null) or
    (requested_role = 'organiser' and edition_id is not null and club_id is null)
  )
);

alter table role_requests enable row level security;

create policy role_requests_read on role_requests for select
  using (user_id = auth.uid() or is_admin());

create policy role_requests_insert on role_requests for insert
  with check (user_id = auth.uid() and status = 'pending' and is_active_user());

create policy role_requests_admin_update on role_requests for update
  using (is_admin())
  with check (is_admin());

revoke delete on role_requests from anon, authenticated;
