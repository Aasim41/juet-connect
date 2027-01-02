-- JUET Connect — Migration 0015: Saved Bookmarks & Post-Event Feedback
-- Idempotent and protected with strict RLS.

create table if not exists public.bookmarks (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  target_type text not null check (target_type in ('post', 'event')),
  target_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists bookmarks_own_all on public.bookmarks;
create policy bookmarks_own_all on public.bookmarks for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and is_active_user());

grant select, insert, delete on public.bookmarks to authenticated;

create table if not exists public.event_feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

alter table public.event_feedback enable row level security;

drop policy if exists event_feedback_own_read on public.event_feedback;
create policy event_feedback_own_read on public.event_feedback for select
  using (
    user_id = auth.uid()
    or is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_feedback.event_id
        and (
          (e.club_id is not null and manages_club(e.club_id))
          or (e.edition_id is not null and manages_edition(e.edition_id))
        )
    )
  );

drop policy if exists event_feedback_own_write on public.event_feedback;
create policy event_feedback_own_write on public.event_feedback for insert
  with check (user_id = auth.uid() and is_active_user());

drop policy if exists event_feedback_own_update on public.event_feedback;
create policy event_feedback_own_update on public.event_feedback for update
  using (user_id = auth.uid() and is_active_user())
  with check (user_id = auth.uid() and is_active_user());

grant select, insert, update on public.event_feedback to authenticated;

create or replace function public.list_event_feedback_manager(p_event_id uuid)
returns table (
  id uuid,
  event_id uuid,
  user_id uuid,
  user_name text,
  rating int,
  comment text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ev events;
begin
  select * into v_ev from events where events.id = p_event_id;
  if not found then return; end if;

  if not (
    is_admin()
    or (v_ev.club_id is not null and manages_club(v_ev.club_id))
    or (v_ev.edition_id is not null and manages_edition(v_ev.edition_id))
  ) then
    return;
  end if;

  return query
  select
    f.id,
    f.event_id,
    f.user_id,
    coalesce(nullif(p.full_name, ''), p.enrolment_no, 'Student'),
    f.rating,
    f.comment,
    f.created_at
  from event_feedback f
  join profiles p on p.id = f.user_id
  where f.event_id = p_event_id
  order by f.created_at desc;
end;
$$;

revoke execute on function public.list_event_feedback_manager(uuid) from public, anon;
grant execute on function public.list_event_feedback_manager(uuid) to authenticated;
