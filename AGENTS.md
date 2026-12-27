# Project rules: JUET Connect

Read `PRD.md` (what) and `TRD.md` (how) before planning any task.

## Working style
- The developer is a solo student. Explain decisions in plain language.
- Work in the phases of TRD section 12, one at a time. Show a plan, build, verify, then stop for approval.
- For UI work, show the running screen or a screenshot at 360px width.
- Ask before adding a paid service, a new major dependency or a feature outside the PRD.

## Code
- TypeScript strict, no `any`. Small feature folders as in TRD section 3.
- Complete, working code. No placeholders or TODO stubs in finished phases.
- Every list and form handles loading, empty and error states.
- Plain words in the UI, one primary button per screen, 16px text, 48px touch targets.

## Safety
- Every new table gets RLS and a policy test in the same change.
- Never put the service role key or FCM credentials in client code or git.
- Change the database only through new migration files.
- Never run destructive commands against the hosted database without asking.

## Themes & visuals
- Zero emojis, zero neon, zero glowing orbs, zero dark blue colors anywhere.
- Every dedicated fest or flagship event theme must include bespoke themed character artwork (`public/themes/*.webp`) and convert the **entire page** (background, sticky header, footer, bottom navbar, and status-bar `theme-color`) into that theme via `src/lib/pageTheme.ts`.
- Keep all logos sharply visible on contrast-matched surfaces; use mobile-first compact sizing with a single bottom navbar across all viewports.

## Done means
Type check, lint and tests pass, and the feature was tried in the browser.
