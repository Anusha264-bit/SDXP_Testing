/**
 * Dump locators on Plant Events (Guddu) so we can fix the smoke test.
 * Run: npx playwright test tests/debug/dump-plant-events-locators.spec.js --project=plant-events-guddu
 */
const { test } = require('@playwright/test');

async function log(msg, data = '') {
  console.log('\n--- ' + msg + (data ? ': ' + JSON.stringify(data, null, 0) : ''));
}

test('Dump Plant Events page structure', async ({ page }) => {
  test.setTimeout(120_000);
  const step = { nav: 45_000, login: 15_000 };

  await page.goto('http://192.168.152.55/', { timeout: step.nav, waitUntil: 'domcontentloaded' });
  const emailBox = page.getByPlaceholder('Email');
  const passwordBox = page.getByPlaceholder('Password');
  const loginBtn = page.getByRole('button', { name: 'Login' });
  const alreadyGuddu = await page.locator('#NameTitlebar').filter({ hasText: /Guddu|TPS Guddu/i }).isVisible().catch(() => false);
  if (!alreadyGuddu) {
    if (!(await emailBox.isVisible().catch(() => false))) {
      await page.locator('.auth-drp .dropdown-toggle').click().catch(() => {});
      await page.getByRole('link', { name: /Log Out/i }).click().catch(() => {});
      await page.waitForTimeout(2000);
      await page.goto('http://192.168.152.55/Account/Login', { timeout: step.nav, waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
    }
    await emailBox.fill('guddu747_ipp_op@cppapk.onmicrosoft.com');
    await passwordBox.fill('Npcc@h81');
    await loginBtn.click();
    await page.waitForTimeout(2000);
  }
  await page.locator('#NameTitlebar').waitFor({ state: 'visible', timeout: step.login }).catch(() => {});

  await page.getByRole('link', { name: /NCC/ }).click();
  await page.waitForTimeout(1500);
  await page.getByRole('link', { name: 'Plant Events' }).first().click();
  await page.waitForTimeout(4000);

  const url = page.url();
  await log('URL after Plant Events click', url);

  // All links with controller / v in main content
  const linksWithController = await page.locator('a[controller][v]').evaluateAll((nodes) =>
    nodes.map((n) => ({ text: (n.textContent || '').trim().slice(0, 60), controller: n.getAttribute('controller'), v: n.getAttribute('v'), href: n.getAttribute('href') }))
  );
  await log('Links with controller and v', linksWithController);

  // All "Plant Events" links
  const peLinks = await page.locator('a').filter({ hasText: 'Plant Events' }).evaluateAll((nodes) =>
    nodes.map((n) => ({ text: (n.textContent || '').trim(), controller: n.getAttribute('controller'), v: n.getAttribute('v'), class: n.className, href: (n.getAttribute('href') || '').slice(0, 80) }))
  );
  await log('Plant Events links', peLinks);

  // Breadcrumb links
  const breadcrumbs = await page.locator('a.breadcrumb_link').evaluateAll((nodes) =>
    nodes.map((n) => (n.textContent || '').trim())
  );
  await log('Breadcrumb links (a.breadcrumb_link)', breadcrumbs);

  // Buttons in main content
  const buttons = await page.locator('button').evaluateAll((nodes) =>
    nodes.map((n) => ({ name: (n.textContent || n.getAttribute('aria-label') || '').trim().slice(0, 50), id: n.id }))
  );
  await log('Buttons', buttons);

  const createEventVisible = await page.getByRole('button', { name: 'Create Event' }).isVisible().catch(() => false);
  const viewAllVisible = await page.getByRole('link', { name: 'View All' }).first().isVisible().catch(() => false);
  await log('Create Event button visible', createEventVisible);
  await log('View All link visible', viewAllVisible);

  await log('Done.');
});
