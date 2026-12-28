# Backend Setup Guide: Supabase + Auth + RLS + Edge Functions

1. **Create a free Supabase project** at https://supabase.com (select Mumbai `ap-south-1` for lowest latency in Guna).
2. **Apply all migrations in order** (via Supabase CLI or SQL Editor):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_auth.sql`
   - `supabase/migrations/0003_rpcs_and_cron.sql`
   - `supabase/migrations/0004_post_replies.sql`
   - `supabase/migrations/0005_post_reads.sql`
   - `supabase/migrations/0006_public_activities_club_notices.sql`
   - `supabase/migrations/0007_role_requests.sql`
   - `supabase/migrations/0008_polls_pins_attendance.sql`
3. **Seed initial campus data:** run `supabase/seed.sql`.
4. **Run the pgTAP policy tests** locally (requires Docker + Supabase CLI):
   ```bash
   supabase start
   supabase test db
   ```
5. **Configure Auth:**
   - Enable **Google** provider with your Google Cloud OAuth Client ID/Secret.
   - Disable **Allow new users to sign up** for Email/Password (or attach `before_user_created_hook` under **Auth -> Hooks -> Before User Created**).
   - Store any Play review test account email inside `app_settings.review_account_emails` before creating it via Admin API.
6. **Deploy Edge Functions:**
   ```bash
   supabase functions deploy send-push
   supabase functions deploy delete-account
   ```
   Set secrets in Supabase Dashboard -> Edge Functions -> Secrets (never commit them):
   - `PUSH_WEBHOOK_SECRET` (also save inside **Supabase Vault**)
   - `FCM_SERVICE_ACCOUNT_JSON` (Firebase service account JSON for HTTP v1 push)
7. **Create `.env.local`** from `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - When `.env.local` is empty, the app persists all changes locally on the device using `localStorage`.
