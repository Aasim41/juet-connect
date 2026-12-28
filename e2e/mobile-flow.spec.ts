// Playwright mobile 360x800 E2E flow spec.
// Run after installing Playwright:
//   npm i -D @playwright/test && npx playwright install chromium
//   npx playwright test e2e/mobile-flow.spec.ts

export const MOBILE_E2E_STEPS = [
  'Launch app at 360x800 -> redirects to /onboarding (Step 1 of 4)',
  'Enter @juetguna.in email -> enrolment auto-prefills on Step 2',
  'Fill name, branch, year, required 10-digit phone -> advance to Step 3',
  'Select Coordinator role + pick a club/wing -> submit request on Step 4',
  'Verify Home screen renders full-bleed hero, quick tiles, and bottom navbar with zero horizontal overflow',
  'Navigate to Clubs and Events -> verify 0 console errors and clean mobile layout',
  'Verify Admin approval flow unlocks Manage tab, pinned notices, quick poll voting, read %, reminder button, and check-in toggle',
] as const;
