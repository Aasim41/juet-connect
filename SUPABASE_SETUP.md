# Phase 2 Setup Guide: Supabase + Auth + RLS

1. **Create a free Supabase project** at https://supabase.com (select Mumbai `ap-south-1` for lowest latency in Guna).
2. **Apply the migrations** (via Supabase CLI or SQL Editor in order):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_auth.sql`
   - `supabase/migrations/0003_rpcs_and_cron.sql`
3. **Run the pgTAP policy tests** locally (requires Docker + Supabase CLI):
   ```bash
   supabase start
   supabase test db
   ```
4. **Configure Auth:**
   - Enable **Google** provider with your Google Cloud OAuth Client ID/Secret.
   - Disable **Allow new users to sign up** for Email/Password (or attach `before_user_created_hook` under **Auth → Hooks → Before User Created**).
   - Store any Play review test account email inside `app_settings.review_account_emails` before creating it via Admin API.
5. **Create `.env.local`** from `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - When `.env.local` is empty, the app stays in local preview mode with real Tachyon 2026 + JUET data.
6. **Before Phase 4 (Push notifications):**
   - Save `PUSH_WEBHOOK_SECRET` inside **Supabase Vault** (never hardcode it in SQL files).
