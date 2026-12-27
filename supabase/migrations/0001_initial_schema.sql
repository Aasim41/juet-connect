-- JUET Connect — Phase 2 Migration 0001: Core Schema & Triggers
-- All timestamps are timestamptz (UTC), displayed in Asia/Kolkata.
-- Money is integer paise.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles & App Settings
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  email text not null,
  enrolment_no text unique,
  branch text,
  year int check (year between 1 and 5),
  phone text,
  is_admin boolean not null default false,
  is_suspended boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  check (enrolment_no is null or char_length(trim(enrolment_no)) > 0)
);

create or replace function normalize_profile_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.enrolment_no := nullif(upper(trim(coalesce(new.enrolment_no, ''))), '');
  new.email := lower(trim(new.email));
  new.phone := nullif(trim(coalesce(new.phone, '')), '');
  return new;
end;
$$;

create trigger trg_profiles_normalize
before insert or update on profiles
for each row execute function normalize_profile_fields();

create table app_settings (
  id int primary key default 1 check (id = 1),
  allowed_email_domains text[] not null default '{}',
  review_account_emails text[] not null default '{}'
);
insert into app_settings default values;

-- ---------------------------------------------------------------------------
-- Clubs & Memberships
-- ---------------------------------------------------------------------------
create table clubs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in ('admin', 'archive', 'new')),
  name text not null,
  parent_body text,
  sub_clubs text[] not null default '{}',
  category text,
  summary text not null,
  about text,
  logo_path text,
  instagram_url text,
  highlights text[] not null default '{}',
  member_count int not null default 0 check (member_count >= 0),
  join_policy text not null default 'open' check (join_policy in ('open', 'approval')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table club_members (
  club_id uuid not null references clubs on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  role text not null default 'member' check (role in ('member', 'coordinator')),
  status text not null default 'approved' check (status in ('pending', 'approved')),
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

-- Keep clubs.member_count synced (counts status = 'approved' only)
create or replace function sync_club_member_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'approved' then
    update clubs set member_count = member_count + 1 where id = new.club_id;
  elsif tg_op = 'DELETE' and old.status = 'approved' then
    update clubs set member_count = greatest(0, member_count - 1) where id = old.club_id;
  elsif tg_op = 'UPDATE' then
    if old.status <> 'approved' and new.status = 'approved' then
      update clubs set member_count = member_count + 1 where id = new.club_id;
    elsif old.status = 'approved' and new.status <> 'approved' then
      update clubs set member_count = greatest(0, member_count - 1) where id = old.club_id;
    end if;
  end if;
  return null;
end;
$$;

create trigger trg_club_members_count
after insert or update of status or delete on club_members
for each row execute function sync_club_member_count();

-- ---------------------------------------------------------------------------
-- Fests & Yearly Editions
-- ---------------------------------------------------------------------------
create table fests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in ('admin', 'archive', 'new')),
  name text not null,
  about text
);

create table fest_editions (
  id uuid primary key default gen_random_uuid(),
  fest_id uuid not null references fests on delete cascade,
  year int not null,
  theme_name text not null,
  tagline text,
  theme jsonb not null default '{"primary":"#1b4d3e","accent":"#d99b26"}',
  banner_path text,
  logo_path text,
  venue text,
  starts_on date,
  ends_on date,
  details jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  unique (fest_id, year)
);

create table fest_organisers (
  edition_id uuid not null references fest_editions on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  primary key (edition_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Events, Teams, Registrations & Team Payments
-- ---------------------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references clubs on delete cascade,
  edition_id uuid references fest_editions on delete cascade,
  kind text not null check (kind in ('event', 'workshop', 'activity')),
  title text not null,
  description text,
  poster_path text,
  sub_club text,
  venue text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reg_opens_at timestamptz not null default now(),
  reg_closes_at timestamptz not null,
  capacity int check (capacity > 0),
  team_min int not null default 1 check (team_min >= 1),
  team_max int not null default 1 check (team_max <= 20),
  fee_paise int not null default 0 check (fee_paise >= 0),
  fee_basis text not null default 'person' check (fee_basis in ('person', 'team')),
  upi_id text,
  upi_payee_name text,
  questions jsonb not null default '[]' check (jsonb_array_length(questions) <= 5),
  members_only boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  cancel_reason text,
  updated_at timestamptz not null default now(),
  check (num_nonnulls(club_id, edition_id) = 1),
  check (ends_at > starts_at),
  check (reg_closes_at > reg_opens_at and reg_closes_at <= ends_at),
  check (team_max >= team_min),
  check (fee_paise = 0 or upi_id is not null),
  check (not members_only or club_id is not null)
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  name text not null,
  join_code text not null unique default encode(gen_random_bytes(4), 'hex'),
  leader_id uuid references profiles on delete set null,
  created_at timestamptz not null default now()
);

create table registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  team_id uuid references teams on delete set null,
  answers jsonb not null default '{}',
  status text not null check (status in ('awaiting_payment', 'under_review', 'confirmed', 'rejected', 'cancelled')),
  utr text,
  reject_reason text,
  expires_at timestamptz,
  reviewed_by uuid references profiles on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, user_id),
  check (status = 'awaiting_payment' or expires_at is null)
);

create unique index registrations_utr_unique
on registrations (utr)
where utr is not null and status <> 'rejected' and team_id is null;

-- Separate team-fee payment table so teammates keep their paid spot
-- even if the team leader deletes their personal account (PRD A4).
create table team_payments (
  team_id uuid primary key references teams on delete cascade,
  event_id uuid not null references events on delete cascade,
  amount_paise int not null check (amount_paise > 0),
  utr text,
  status text not null check (status in ('awaiting_payment', 'under_review', 'confirmed', 'rejected', 'cancelled')),
  reject_reason text,
  expires_at timestamptz,
  reviewed_by uuid references profiles on delete set null,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create unique index team_payments_utr_unique
on team_payments (utr)
where utr is not null and status <> 'rejected';

create index registrations_event_status_idx on registrations (event_id, status);
create index registrations_user_idx on registrations (user_id);

-- ---------------------------------------------------------------------------
-- Posts (Notices), Notifications, Device Tokens, Reports & Audit Log
-- ---------------------------------------------------------------------------
create table posts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references clubs on delete cascade,
  edition_id uuid references fest_editions on delete cascade,
  author_id uuid default auth.uid() references profiles on delete set null,
  title text not null check (char_length(title) <= 100),
  body text not null check (char_length(body) <= 3000),
  image_path text,
  sub_club text,
  audience text not null default 'public' check (audience in ('public', 'members')),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  deleted_at timestamptz,
  check (num_nonnulls(club_id, edition_id) = 1)
);

create index posts_club_created_idx on posts (club_id, created_at desc) where deleted_at is null;
create index posts_edition_created_idx on posts (edition_id, created_at desc) where deleted_at is null;

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  title text not null,
  body text not null,
  url text not null,
  read_at timestamptz,
  pushed_at timestamptz,
  claimed_at timestamptz,
  dedupe_key text,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);

create index notifications_unpushed_idx
on notifications (created_at)
where pushed_at is null;

create table device_tokens (
  token text primary key,
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  updated_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references profiles on delete set null,
  post_id uuid references posts on delete cascade,
  event_id uuid references events on delete cascade,
  reason text not null check (char_length(trim(reason)) > 0),
  resolved boolean not null default false,
  resolved_by uuid references profiles on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, event_id) = 1),
  unique (reporter_id, post_id),
  unique (reporter_id, event_id)
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target text,
  created_at timestamptz not null default now()
);
