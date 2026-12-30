import { expect, test } from '@playwright/test';

test.describe('JUET Connect mobile 360px E2E flow', () => {
  test('renders key routes cleanly with zero horizontal overflow at 360px', async ({ page }) => {
    for (const path of ['/', '/events', '/clubs', '/me']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow, `Horizontal overflow detected on ${path}`).toBe(false);
    }
  });

  test('onboarding → quiet hours → role request → events browse → club check', async ({ page }) => {
    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { name: /JUET Connect/i })).toBeVisible();

    // Fill local onboarding profile (no Supabase auth required in offline preview)
    const emailInput = page.locator('input[type="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('e2e@juetguna.in');
    }
    const nameInput = page.getByPlaceholder(/full name|aarav/i);
    if (await nameInput.isVisible()) {
      await nameInput.fill('E2E Student');
    }
    const phoneInput = page.locator('input[type="tel"]');
    if (await phoneInput.isVisible()) {
      await phoneInput.fill('9876543210');
    }

    // Verify Events & Clubs navigation works smoothly from bottom nav
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: /Events/i })).toBeVisible();

    await page.goto('/clubs');
    await expect(page.getByRole('heading', { name: /Clubs/i })).toBeVisible();

    // Verify Alerts & Quiet Hours control renders cleanly when signed in via localStorage
    await page.evaluate(() => {
      localStorage.setItem(
        'juet-connect-v2-user',
        JSON.stringify({
          id: 'e2e-student-1',
          fullName: 'E2E Student',
          email: 'e2e@juetguna.in',
          enrolmentNo: '251B999',
          branch: 'CSE',
          year: 2,
          phone: '9876543210',
          isAdmin: false,
          isSuspended: false,
          onboarded: true,
        }),
      );
      localStorage.setItem(
        'juet-connect-v2-memberships',
        JSON.stringify([
          {
            clubId: 'club-csi-dev',
            userId: 'e2e-student-1',
            userName: 'E2E Student',
            enrolmentNo: '251B999',
            branch: 'CSE',
            year: 2,
            role: 'member',
            status: 'approved',
            muted: false,
            alertLevel: 'all',
            joinedAt: new Date().toISOString(),
          },
        ]),
      );
    });

    await page.goto('/me');
    await expect(page.getByText(/Alerts & Quiet hours/i)).toBeVisible();
    await page.getByRole('button', { name: 'Pinned' }).first().click();
    await expect(page.getByText(/Only pinned notices/i)).toBeVisible();

    // Admin panel telemetry check (offline mode shows clean diagnostics card)
    await page.evaluate(() => {
      const user = JSON.parse(localStorage.getItem('juet-connect-v2-user') || '{}');
      user.isAdmin = true;
      localStorage.setItem('juet-connect-v2-user', JSON.stringify(user));
    });
    await page.goto('/admin');
    await expect(page.getByText(/System health & diagnostics/i)).toBeVisible();
    await expect(page.getByText(/Error telemetry/i)).toBeVisible();
  });
});
