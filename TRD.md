# TRD: JUET Connect

Technical Requirements Document (v1.2, locked before Phase 1). Read with `PRD.md`.

## 1. Architecture
```
React PWA (Vite) ── Cloudflare Pages (static hosting + OG Function)
   │  └─ Android app: the same PWA wrapped as a Trusted Web Activity
   ▼
Supabase: Auth (Google + review-only email) · Postgres + RLS · Storage · Edge Functions · cron
   ▼
Firebase Cloud Messaging (push only)
```
Security lives in the database (RLS and SQL functions). The client is never trusted.

## 2. Stack
| Area | Choice |
|---|---|
| App | React, TypeScript (strict), Vite |
| Routing and data | React Router, TanStack Query |
| UI | Tailwind CSS, lucide-react icons |
| Forms | React Hook Form, Zod |
| PWA | vite-plugin-pwa (injectManifest, one service worker that also handles FCM) |
| Backend | Supabase |
| Push | FCM web SDK; HTTP v1 API from an Edge Function |
| Android | Bubblewrap (Trusted Web Activity) |
| Tests | Vitest, Testing Library, Playwright, SQL policy tests with pgTAP |

Use current stable versions and commit the lockfile.

## 3. Folder structure
```
src/
  app/            router, providers, layout
  features/       auth, clubs, fests, events, registrations, posts,
                  notifications, manage, admin, legal
  components/ui/  shared components
  lib/            supabase.ts, fcm.ts, theme.ts, dates.ts, csv.ts, mockData.ts (Phase 1)
  sw.ts
supabase/
  migrations/     SQL files
  functions/      send-push, delete-account
  tests/          pgTAP
public/           icons, .well-known/assetlinks.json
.github/workflows/ ci.yml, backup.yml
```

## 4. Routes
`/` · `/events` · `/events/:id` · `/fests` · `/fests/:slug/:year` · `/archive` · `/clubs` · `/clubs/:slug` · `/me` · `/me/registrations` · `/notifications` · `/onboarding` · `/manage` · `/manage/clubs/:id` · `/manage/editions/:id` · `/admin` · `/privacy` · `/terms` · `/delete-account`

## 5. Database (Phase 2 migration notes)
All times are `timestamptz` (UTC), shown in `Asia/Kolkata`. Money is integer paise.

Key tables: `profiles`, `app_settings`, `clubs` (with trigger-kept `member_count` counting `status = 'approved'` across insert/update/delete), `club_members`, `fests`, `fest_editions`, `fest_organisers`, `events` (`fee_basis`: `'person' | 'team'`, `upi_payee_name`, `cancel_reason`, `updated_at`, `reg_closes_at > reg_opens_at and reg_closes_at <= ends_at`), `teams`, `registrations` (`expires_at` set only while `awaiting_payment`, `reviewed_by`, `reviewed_at`), `team_payments` (team-fee status/UTR keyed by `team_id` so teammates retain payment status if the leader deletes their account; personal registrations and personal payment data cascade on account deletion per PRD A4), `posts` (`updated_at`, `deleted_at`), `notifications` (`claimed_at`, partial index `where pushed_at is null`), `device_tokens`, `reports` (`unique (reporter_id, post_id)`, `unique (reporter_id, event_id)`), `audit_log`.

Normalization: `enrolment_no` normalized with `nullif(upper(trim(enrolment_no)), '')`. UTR normalized with `upper(regexp_replace(utr, '\s+', '', 'g'))`.

## 6. Permissions & RLS
- Enable RLS on every table. No policy means no access.
- `is_member(c)` checks `is_active_user()`; suspended users lose members-only reads and all writes (including profile edits).
- Archived editions (`status = 'archived'`): edition, events and posts are read-only for everyone except admin.
- Soft-deleted posts (`deleted_at is not null`): readable by admin only. Perform deletion via `delete_post(post_id)` RPC so PostgREST doesn't hit the SELECT-policy trap on UPDATE.
- Before User Created Auth Hook rejects disallowed email domains and public email signups, allowlisting admin-created Play review accounts. Also disable public email signups in Supabase Auth settings.
- Revoke `EXECUTE` from `public, anon, authenticated` on all `security definer` functions, granting only to the required role.

## 7. Server functions (Postgres RPC)
- `join_club`, `leave_club`, `decide_member`, `set_coordinator` (only admin removes coordinators)
- `register(event, answers, team_name?, join_code?)` — locks event row `FOR UPDATE`, validates custom questions schema `[{id, type, label, required, options?, maxLength?}]`, resets all fields + `created_at` + `expires_at` on revive.
- `cancel_registration(id)` — reassigns leader + expiry if leader leaves unpaid team.
- `submit_utr(id, utr)` — checks capacity for full team when resubmitting a rejected team payment.
- `review_payment(id, approve, reason)` — atomic team updates, writes `audit_log`.
- `delete_post(post_id)` — soft-deletes post and hides it from non-admins.
- `event_registrants(event)` — manager only; returns name, enrolment, branch, year, email, phone, answers, team_name, is_leader, team_below_min, utr, payment_status, status.
- `seats_left(event)` — returns `null` when `capacity is null`, otherwise remaining count.
- `my_teammates(event)` — own team: `full_name`, `branch`, `year` only.
- `register_device(token)` — upserts & reassigns token to current user.
- `admin_*` — assign organisers, suspend users, set admin.

Team-fee rules:
- Late joiner to a `confirmed` team becomes `confirmed`.
- Late joiner to an `under_review` team becomes `under_review`.
- Unpaid 24 h expiry expires all teammates on the team together (never expires `under_review`).

## 8. Notifications
1. Triggers insert into `notifications` (skipping muted members).
2. Statement-level trigger wakes `send-push` once per batch via `pg_net` using `PUSH_WEBHOOK_SECRET` stored in **Supabase Vault** (never hardcoded in migrations).
3. 5-minute cron retries `pushed_at is null and (claimed_at is null or claimed_at < now() - interval '2 minutes')`.
4. Batched manager pushes (PRD P6): skip immediate push for pending joins and `under_review` payments; a periodic cron sends one summary notification per club/event with a time-bucketed `dedupe_key`.
5. Day-before reminder uses `dedupe_key = 'reminder:<event>:<starts_at>'`.

## 9. Storage
- Public bucket `media`: `clubs/<club_id>/`, `editions/<edition_id>/`, `events/<event_id>/`.
- Private bucket `private-media`: `posts/<post_id>/<file>.webp` for members-only post images, read via short-lived signed URLs checked against the `posts` RLS policy.
- Guard UUID casts in storage policies, use unique filenames with `Cache-Control: max-age=31536000, immutable` on public files, delete replaced files, limit 1 MB images compressed to WebP (max 1600px) in browser.

## 10. Theming
`fest_editions.theme` holds `{ primary, accent }` hex values validated with Zod. Applied as CSS variables on the edition container only, as fills (banners, badges, buttons) with auto-picked black/white text checked for AA contrast.

## 11. Client behaviour & release
- Offline: persist only public queries (clubs, fests, published events) to IndexedDB; never cache private data in the service worker; clear private state and delete FCM token on sign-out.
- Manager date inputs parsed explicitly as `Asia/Kolkata` (`+05:30`).
- One service worker (`src/sw.ts`) using `vite-plugin-pwa` `injectManifest`.
- Cloudflare Pages Function serves OG meta tags for `/events/:id`, `/clubs/:slug`, `/fests/:slug/:year`. Exclude `/.well-known/*` from SPA fallback and bot protection.
- Bubblewrap TWA with notification delegation, `assetlinks.json`, keystore backed up outside git, 12 testers × 14 continuous days.

## 12. Build phases
| # | Phase | Done when |
|---|---|---|
| 1 | Screens with fake data | All PRD screens approved on a phone |
| 2 | Database, RLS, auth, onboarding | Policy tests pass |
| 3 | Clubs, posts | Join and post work end to end |
| 4 | Push and inbox | Push arrives with app closed |
| 5 | Events, registration, teams, payments | Concurrency test passes |
| 6 | Fests, themes, archive | Theme change needs no deploy |
| 7 | Admin, reports, account deletion, legal pages | All admin tasks done in the UI |
| 8 | Polish, offline, accessibility | PRD section 8 met |
| 9 | Android wrap, closed test, release | PRD section 10 met |
