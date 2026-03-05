/**
 * Run this to see what locators/elements exist on each page.
 * Use it to fix the smoke test selectors from real DOM.
 *
 * Run: npx playwright test tests/debug/dump-availability-notice-locators.spec.js --project=chromium
 */
import { test } from '@playwright/test';

function log(msg, data = '') {
  console.log('\n--- ' + msg + (data ? ': ' + JSON.stringify(data, null, 0) : ''));
}

test('Dump locators on Availability Notice flow', async ({ page }) => {
  test.setTimeout(180_000);

  const base = 'http://192.168.152.55/';
  await page.goto(base);
  log('1. After goto', { url: page.url() });

  // Login if needed
  const emailInput = page.locator('input[name="email"]');
  try {
    await emailInput.waitFor({ state: 'visible', timeout: 8000 });
    log('1. Login form visible');
    await emailInput.fill('balloki_ipp_op@cppapk.onmicrosoft.com');
    await page.fill('input[name="password"]', 'Npcc@h81');
    await page.locator('#btnLogin').click();
    await page.locator('#NameTitlebar').waitFor({ state: 'visible', timeout: 25000 });
    log('1. Logged in, dashboard visible');
  } catch {
    log('1. No login form or already logged in');
  }

  await page.locator('#NameTitlebar').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  log('2. Dashboard', { url: page.url(), titlebar: await page.locator('#NameTitlebar').isVisible().catch(() => false) });

  // NCC menu
  const leftSidebar = page.locator('div.fixed-sidebar-left');
  await leftSidebar.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  const nccLink = leftSidebar.locator('a', { hasText: 'NCC' }).first();
  await nccLink.click({ timeout: 8000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));

  const availLink = page.locator('a[controller="NPCC"][v="DeclarationOfAvailCapacityList"]', { hasText: 'Availability Notice' });
  await availLink.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  log('3. Availability Notice link', { visible: await availLink.isVisible().catch(() => false) });

  await availLink.click({ timeout: 15000, force: true });
  await new Promise((r) => setTimeout(r, 3000));

  const listUrl = page.url();
  const pageContainer = page.locator('#pageContainer');
  const pageContainerVisible = await pageContainer.isVisible().catch(() => false);
  log('4. List page (after click Availability Notice)', {
    url: listUrl,
    pageContainerVisible,
  });

  // Dump headings / text that might be the list title
  const possibleHeadings = [
    'Declaration of Available Capacity List',
    'Declaration of Available Capacity',
    'Available Capacity List',
  ];
  for (const text of possibleHeadings) {
    const loc = page.getByText(text, { exact: true });
    const count = await loc.count();
    const visible = count ? await loc.first().isVisible().catch(() => false) : false;
    if (count) log('4. Heading exact "' + text + '"', { count, visible });
  }
  const regexHeading = page.getByText(/Declaration of Available Capacity/i);
  const regexCount = await regexHeading.count();
  log('4. Heading regex /Declaration of Available Capacity/i', { count: regexCount });
  if (regexCount > 0) {
    for (let i = 0; i < Math.min(regexCount, 3); i++) {
      const el = regexHeading.nth(i);
      const text = await el.textContent().catch(() => '');
      const tag = await el.evaluate((n) => n.tagName).catch(() => '');
      log('4. Match #' + (i + 1), { tag, text: (text || '').trim().slice(0, 80) });
    }
  }

  // Panel heading (original selector)
  const panelH6 = page.locator('#pageContainer div.panel-heading h6');
  const panelH6Count = await panelH6.count();
  log('4. #pageContainer div.panel-heading h6', { count: panelH6Count });
  if (panelH6Count > 0) {
    const text = await panelH6.first().textContent().catch(() => '');
    log('4. First panel h6 text', { text: (text || '').trim() });
  }

  // New Availability button
  const newAvailBtn = page.getByRole('button', { name: 'New Availability' });
  const btnVisible = await newAvailBtn.isVisible().catch(() => false);
  log('4. Button "New Availability"', { visible: btnVisible });

  if (btnVisible) {
    await newAvailBtn.click();
    await new Promise((r) => setTimeout(r, 4000));
  }

  log('5. After click New Availability', { url: page.url() });
  const breadcrumb = page.locator('a.breadcrumb_link', { hasText: 'Availability Notice' });
  log('5. Breadcrumb a.breadcrumb_link', { visible: await breadcrumb.isVisible().catch(() => false) });
  const newPageHeading = page.getByText(/Declaration of Available Capacity/i);
  const newCount = await newPageHeading.count();
  log('5. Heading regex on New Availability page', { count: newCount });
  if (newCount > 0) {
    const text = await newPageHeading.first().textContent().catch(() => '');
    log('5. First heading text', { text: (text || '').trim().slice(0, 80) });
  }

  log('Done.');
});
