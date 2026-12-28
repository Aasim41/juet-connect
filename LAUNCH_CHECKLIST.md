# JUET Connect — Production Launch Checklist

Everything in code is built across Phases 1–9. The remaining steps below require your live external accounts/credentials (never commit secrets to git):

## 1. Supabase (Phases 2–7)
- [ ] Create project in **Mumbai (`ap-south-1`)**
- [ ] Run migrations `0001` through `0008` in order + `supabase/seed.sql`
- [ ] Promote your maintainer account via SQL: `update profiles set is_admin = true where email = 'your@juetguna.in';`
- [ ] Run `supabase test db` (pgTAP RLS & concurrency checks)
- [ ] Enable Google OAuth; disable email/password public sign-up
- [ ] Deploy `send-push` and `delete-account` Edge Functions
- [ ] Set `PUSH_WEBHOOK_SECRET` and `FCM_SERVICE_ACCOUNT_JSON` secrets

## 2. Firebase Cloud Messaging (Phase 4)
- [ ] Create Firebase project and register Web App
- [ ] Generate Web Push VAPID key pair
- [ ] Add `VITE_FIREBASE_*` keys to hosting environment variables

## 3. Web Hosting — Cloudflare Pages (Phase 8)
- [ ] Connect `Aasim41/juet-connect` (`main` branch)
- [ ] Build command: `npm run build`, output directory: `dist`
- [ ] Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_FIREBASE_*` env vars
- [ ] Verify `/.well-known/assetlinks.json` serves as `application/json` (excluded from SPA fallback)

## 4. Android Release (Phase 9)
- [ ] Replace `REPLACE_WITH_PLAY_APP_SIGNING_SHA256_FINGERPRINT` in `public/.well-known/assetlinks.json`
- [ ] Generate a signed Android release keystore **outside** the repository:
  ```bash
  keytool -genkey -v -keystore ~/juet-connect-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias juet-connect
  ```
- [ ] Back up signing keystore **outside** the repository (never commit `.jks`)
- [ ] Build signed `.aab` for Google Play Console
- [ ] Complete Data Safety, Privacy Policy URL, Delete Account URL, and 12-tester / 14-day closed test
