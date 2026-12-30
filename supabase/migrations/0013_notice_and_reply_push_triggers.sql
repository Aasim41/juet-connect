-- JUET Connect — Migration 0013:
-- 1. Automatic notification rows when a club notice is published immediately (respecting alert_level)
-- 2. Automatic notification row when someone replies to a notice
-- 3. Self-test push RPC so any signed-in user can verify real locked-screen delivery on their phone

create or replace function public.notify_on_new_post()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_club_name text;
  v_club_slug text;
begin
  -- Skip deleted posts or future scheduled posts (those notify when publish_due_scheduled_posts runs)
  if new.deleted_at is not null or new.club_id is null then
    return new;
  end if;
  if new.scheduled_for is not null and new.scheduled_for > now() and new.published_at is null then
    return new;
  end if;

  select name, slug into v_club_name, v_club_slug from clubs where id = new.club_id;

  insert into notifications (user_id, title, body, url)
  select
    cm.user_id,
    coalesce(v_club_name, 'Club') || ': ' || new.title,
    left(regexp_replace(coalesce(new.body, ''), '\s+', ' ', 'g'), 140),
    '/clubs/' || coalesce(v_club_slug, '')
  from club_members cm
  where cm.club_id = new.club_id
    and cm.status = 'approved'
    and cm.user_id <> new.author_id
    and coalesce(cm.alert_level, case when cm.muted then 'muted' else 'all' end) <> 'muted'
    and (
      coalesce(cm.alert_level, 'all') = 'all'
      or new.is_pinned = true
    );

  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists trg_posts_notify_members on public.posts;
create trigger trg_posts_notify_members
after insert on public.posts
for each row execute function public.notify_on_new_post();

create or replace function public.notify_on_new_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post record;
  v_replier_name text;
  v_club_slug text;
begin
  select id, club_id, author_id, title into v_post
  from posts
  where id = new.post_id and deleted_at is null;

  if not found or v_post.author_id = new.author_id then
    return new;
  end if;

  select coalesce(nullif(full_name, ''), enrolment_no, 'A student')
    into v_replier_name
    from profiles where id = new.author_id;

  if v_post.club_id is not null then
    select slug into v_club_slug from clubs where id = v_post.club_id;
  end if;

  insert into notifications (user_id, title, body, url)
  values (
    v_post.author_id,
    'New reply on: ' || v_post.title,
    coalesce(v_replier_name, 'Someone') || ': ' || left(coalesce(new.body, ''), 120),
    case when v_club_slug is not null then '/clubs/' || v_club_slug else '/' end
  );

  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists trg_replies_notify_author on public.post_replies;
create trigger trg_replies_notify_author
after insert on public.post_replies
for each row execute function public.notify_on_new_reply();

-- Self-test push RPC: queues a test notification strictly for the caller
create or replace function public.send_test_push_self()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := assert_active_user();
  v_tokens int := 0;
begin
  select count(*)::int into v_tokens from device_tokens where user_id = v_uid;

  insert into notifications (user_id, title, body, url)
  values (
    v_uid,
    'JUET Connect test alert',
    'Push notifications are working on your account.',
    '/me'
  );

  return jsonb_build_object('queued', true, 'device_tokens_count', v_tokens);
end;
$$;

revoke execute on function public.send_test_push_self() from public, anon;
grant execute on function public.send_test_push_self() to authenticated;
