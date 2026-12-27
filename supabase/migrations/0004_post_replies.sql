-- JUET Connect — Migration 0004: Threaded Replies on Notices & Posts
-- Lets students ask questions and coordinate directly on notices, replacing scattered WhatsApp groups.

create table post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts on delete cascade,
  author_id uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 800),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index post_replies_post_created_idx on post_replies (post_id, created_at asc) where deleted_at is null;

alter table post_replies enable row level security;

-- Readable strictly if the parent post is readable (respects public vs internal members-only & soft-deletes)
create policy post_replies_read on post_replies for select
  using (
    (deleted_at is null or is_admin())
    and exists (
      select 1 from posts p
      where p.id = post_replies.post_id
        and (p.deleted_at is null or is_admin())
        and (
          (p.audience = 'public')
          or (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
          or (p.edition_id is not null and (is_edition_registrant(p.edition_id) or manages_edition(p.edition_id)))
        )
    )
  );

-- Active users can reply to posts they are allowed to read
create policy post_replies_insert on post_replies for insert
  with check (
    is_active_user()
    and author_id = auth.uid()
    and exists (
      select 1 from posts p
      where p.id = post_replies.post_id
        and p.deleted_at is null
        and (
          (p.audience = 'public')
          or (p.club_id is not null and (is_member(p.club_id) or manages_club(p.club_id)))
          or (p.edition_id is not null and (is_edition_registrant(p.edition_id) or manages_edition(p.edition_id)))
        )
    )
  );

-- Authors, wing managers, and admins can remove replies
create policy post_replies_delete on post_replies for delete
  using (
    author_id = auth.uid()
    or is_admin()
    or exists (
      select 1 from posts p
      where p.id = post_replies.post_id
        and ((p.club_id is not null and manages_club(p.club_id)) or (p.edition_id is not null and manages_edition(p.edition_id)))
    )
  );

grant select, insert, delete on post_replies to authenticated;
grant select on post_replies to anon;
