-- JUET Connect — Phase 2 pgTAP Policy & Concurrency Tests
-- Run locally with: supabase test db

begin;
select plan(9);

-- Seed test users
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'student1@juetguna.in'),
  ('22222222-2222-2222-2222-222222222222', 'student2@juetguna.in'),
  ('33333333-3333-3333-3333-333333333333', 'coord1@juetguna.in'),
  ('44444444-4444-4444-4444-444444444444', 'admin1@juetguna.in')
on conflict (id) do nothing;

update profiles set is_admin = true where id = '44444444-4444-4444-4444-444444444444';

insert into clubs (id, slug, name, summary, join_policy) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'test-club', 'Test Club', 'Test summary', 'open');

insert into club_members (club_id, user_id, role, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'coordinator', 'approved');

insert into posts (id, club_id, author_id, title, body, audience) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Secret', 'Members only body', 'members');

insert into events (id, club_id, kind, title, starts_at, ends_at, reg_opens_at, reg_closes_at, capacity, status) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workshop', 'Unlimited Open Talk', now() + interval '2 days', now() + interval '3 days', now() - interval '1 day', now() + interval '1 day', null, 'published'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workshop', 'One Seat Workshop', now() + interval '2 days', now() + interval '3 days', now() - interval '1 day', now() + interval '1 day', 1, 'published');

-- 1. Member count trigger counts approved members
select is(
  (select member_count from clubs where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'clubs.member_count counts approved members'
);

-- 2. Unlimited capacity returns NULL from seats_left
select is(
  seats_left('cccccccc-cccc-cccc-cccc-cccccccccccc'),
  null,
  'seats_left returns null for unlimited capacity'
);

-- Act as student1 (non-member)
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

-- 3. Student cannot escalate themselves to admin
select throws_ok(
  $$update profiles set is_admin = true where id = '11111111-1111-1111-1111-111111111111'$$,
  null,
  'student cannot grant themselves is_admin'
);

-- 4. Non-member cannot read members-only post
select is(
  (select count(*)::int from posts where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0,
  'non-member cannot read members-only post'
);

-- 5. Student cannot write directly to registrations table
select throws_ok(
  $$insert into registrations (event_id, user_id, status) values ('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'confirmed')$$,
  null,
  'direct insert into registrations is blocked'
);

-- 6. Student registers for the 1-seat event through RPC
select lives_ok(
  $$select register('dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'student1 takes the last seat via register RPC'
);

-- Act as student2
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

-- 7. Second student fails to take the full last seat
select throws_ok(
  $$select register('dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  'EVENT_FULL',
  'student2 blocked because last seat is already taken'
);

-- 8. Non-manager cannot call review_payment
select throws_ok(
  $$select review_payment(gen_random_uuid(), true, '')$$,
  null,
  'non-manager cannot approve payments'
);

-- Act as coordinator and soft-delete post via RPC
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select lives_ok(
  $$select delete_post('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'coordinator can soft-delete post via delete_post RPC'
);

select * from finish();
rollback;
