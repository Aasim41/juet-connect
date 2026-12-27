-- JUET Connect — Migration 0005: Notice Read Receipts
-- Lets students tap "Mark as read" and lets club coordinators / admins see who read each notice with exact timestamps.

create table post_reads (
  post_id uuid not null references posts on delete cascade,
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  read_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index post_reads_post_idx on post_reads (post_id, read_at desc);

alter table post_reads enable row level security;

-- Students see their own receipt; coordinators/organisers/admins see everyone who read their club's notices
create policy post_reads_read on post_reads for select
  using (
    user_id = auth.uid()
    or is_admin()
    or exists (
      select 1 from posts p
      where p.id = post_reads.post_id
        and ((p.club_id is not null and manages_club(p.club_id)) or (p.edition_id is not null and manages_edition(p.edition_id)))
    )
  );

-- Active users can mark posts they are allowed to read as read
create policy post_reads_insert on post_reads for insert
  with check (
    is_active_user()
    and user_id = auth.uid()
    and exists (
      select 1 from posts p
      where p.id = post_reads.post_id
        and p.deleted_at is null
        and (
          p.audience = 'public'
          or (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
        )
    )
  );

grant select, insert on post_reads to authenticated;
