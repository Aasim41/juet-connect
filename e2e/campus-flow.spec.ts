import { expect, test } from '@playwright/test';

test.describe('JUET Connect mobile 360px E2E flow', () => {
  test('renders key routes cleanly with zero horizontal overflow at 360px', async ({ page }) => {
    for (const path of ['/', '/events', '/archive', '/clubs', '/me', '/me/saved']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow, `Horizontal overflow detected on ${path}`).toBe(false);
    }
  });

  test('past events archive, bookmarks, quiet hours, and admin diagnostics work', async ({ page }) => {
    // Past events & archive visibility on /events and /archive
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: /Events/i })).toBeVisible();
    await expect(page.getByText(/Past events & archive/i)).toBeVisible();

    await page.goto('/archive');
    await expect(page.getByRole('heading', { name: /Archive/i })).toBeVisible();
    await expect(page.getByText(/Tachyon/i).first()).toBeVisible();
    await expect(page.getByText(/Cine Sanskriti/i).first()).toBeVisible();

    // Sign in via localStorage to verify Saved, Quiet Hours, and Admin telemetry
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

    // Save an event bookmark and verify it shows under /me/saved
    await page.goto('/events/evt-cine-sanskriti');
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /^Saved$/i })).toBeVisible();
    await page.goto('/me/saved');
    await page.getByRole('tab', { name: /Events \(1\)/i }).click();
    await expect(page.getByText(/Cine Sanskriti/i).first()).toBeVisible();

    // Quiet hours & per-club alert level on /me
    await page.goto('/me');
    await expect(page.getByText(/Alerts & Quiet hours/i)).toBeVisible();
    await page.getByRole('button', { name: 'Pinned' }).first().click();
    await expect(page.getByText(/Only pinned notices/i)).toBeVisible();

    // Admin panel telemetry check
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
