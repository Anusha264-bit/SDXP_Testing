import { test, expect } from '@playwright/test';

test('Authenticate IPP user', async ({ page }) => {
  await page.goto('http://192.168.152.55/');

  await expect(page.locator('input[name="email"]')).toBeVisible();

  await page.fill('input[name="email"]', 'balloki_ipp_op@cppapk.onmicrosoft.com');
  await page.fill('input[name="password"]', 'Npcc@h81');

  await page.getByRole('button', { name: /login/i }).click();

  // Dismiss Chrome "Check your saved passwords" / data-breach dialog if it appears
  await page.waitForTimeout(2000);
  const closeBtn = page.getByRole('button', { name: /^Close$/i });
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click();
    await page.waitForTimeout(500);
  }

  // dashboard = login success (allow time for redirect and dashboard load)
  await expect(page.locator('#NameTitlebar')).toBeVisible({ timeout: 30000 });

  await page.context().storageState({ path: 'storageState.json' });
});
