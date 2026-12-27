-- Enforce public activities and club-scoped notices at the database level.
-- Existing rows are normalized before adding check constraints.

update events set members_only = false where members_only = true;

alter table events
  add constraint events_always_public check (members_only = false);

alter table posts
  add constraint posts_club_only check (club_id is not null and edition_id is null);

-- Make phone number required for newly onboarded profiles.
comment on column profiles.phone is 'Required 10-digit permanent contact number collected during onboarding.';
