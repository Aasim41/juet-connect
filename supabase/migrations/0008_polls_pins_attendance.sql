-- Pinned notices, quick notice polls, and QR attendance check-in.

alter table posts
  add column if not exists is_pinned boolean not null default false,
  add column if not exists poll_question text,
  add column if not exists poll_options text[];

alter table registrations
  add column if not exists checked_in_at timestamptz;

create table if not exists post_poll_votes (
  post_id uuid not null references posts on delete cascade,
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  option_index int not null check (option_index >= 0),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table post_poll_votes enable row level security;

create policy poll_votes_read on post_poll_votes for select
  using (
    exists (
      select 1 from posts p
      where p.id = post_poll_votes.post_id
        and p.deleted_at is null
        and (
          p.audience = 'public'
          or is_member(p.club_id)
          or manages_club(p.club_id)
        )
    )
  );

create policy poll_votes_upsert on post_poll_votes for insert
  with check (user_id = auth.uid() and is_active_user());

create policy poll_votes_update on post_poll_votes for update
  using (user_id = auth.uid() and is_active_user())
  with check (user_id = auth.uid() and is_active_user());
