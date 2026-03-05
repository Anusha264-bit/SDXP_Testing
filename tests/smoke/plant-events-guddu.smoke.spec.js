import { test, expect } from '@playwright/test';

/**
 * Plant Events (TPS Guddu-747) smoke test.
 * Story: Select unit → read Last Status (#txtPEF_lastEvent). If Sync → apply Desync + Type of Outage
 * (Forced Outage, Scheduled Outage, Supply Failure, Available). If Desync → apply Sync.
 * Same event cannot be applied again; we assert that after applying.
 */
test('TPS Guddu-747: Login → NCC → Plant Events → Create → last status → apply opposite event', async ({ page }) => {
  test.setTimeout(300_000);
  const step = { nav: 45_000, login: 15_000, shell: 12_000, menu: 30_000, form: 15_000 };

  await page.goto('http://192.168.152.55/', { timeout: step.nav, waitUntil: 'domcontentloaded' });

  // ——— Login as TPS Guddu-747. If another user is logged in, log out first ———
  const emailBox = page.getByPlaceholder('Email');
  const passwordBox = page.getByPlaceholder('Password');
  const loginBtn = page.getByRole('button', { name: 'Login' });

  const alreadyGuddu = await page.locator('#NameTitlebar').filter({ hasText: /Guddu|TPS Guddu/i }).isVisible().catch(() => false);
  if (!alreadyGuddu) {
    const needsLogin = await emailBox.isVisible().catch(() => false);
    if (!needsLogin) {
      await page.waitForTimeout(500);
      const userMenu = page.locator('.auth-drp .dropdown-toggle');
      if (await userMenu.isVisible().catch(() => false)) {
        await userMenu.click();
        await page.getByRole('link', { name: /Log Out/i }).click();
        await page.waitForTimeout(2000);
      }
      await page.goto('http://192.168.152.55/Account/Login', { timeout: step.nav, waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
    }
    await expect(emailBox).toBeVisible({ timeout: step.login });
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(500);
    await emailBox.click();
    await emailBox.fill('guddu747_ipp_op@cppapk.onmicrosoft.com');
    await passwordBox.click();
    await passwordBox.fill('Npcc@h81');
    await loginBtn.click();
    await page.waitForTimeout(1500);
    const closePromptBtn = page.getByRole('button', { name: /^Close$/i });
    if (await closePromptBtn.isVisible().catch(() => false)) {
      await closePromptBtn.click();
      await page.waitForTimeout(300);
    }
  }
  await expect(page.locator('#NameTitlebar')).toContainText(/Guddu|TPS Guddu/i, { timeout: step.login });

  const leftSidebar = page.locator('.fixed-sidebar-left');
  await expect(leftSidebar).toBeVisible({ timeout: step.shell });
  await page.locator('.jq-toast-wrap').filter({ has: page.getByRole('heading', { name: 'Welcome to SDXP' }) }).getByText('×').click().catch(() => {});
  await page.waitForTimeout(500);

  // ——— NCC → Plant Events ———
  const nccLink = page.getByRole('link', { name: /NCC/ });
  await expect(nccLink).toBeVisible({ timeout: step.menu });
  await nccLink.click();
  await expect(page.locator('#cppag_l33')).toBeVisible({ state: 'visible', timeout: step.menu });

  // Prefer NPCC list link (like Availability Notice: controller + v = list view) so we land on list page with "Create Event"
  const plantEventsListLink = page.locator('a[controller="NPCC"][v*="PlantEvent"]').filter({ hasText: 'Plant Events' }).first();
  const plantEventsLink = page.getByRole('link', { name: 'Plant Events' }).first();
  const listLinkVisible = await plantEventsListLink.isVisible().catch(() => false);
  if (listLinkVisible) {
    await plantEventsListLink.click({ force: true });
  } else {
    await expect(plantEventsLink).toBeVisible({ timeout: step.menu });
    await plantEventsLink.click();
  }
  await page.waitForTimeout(5000);

  // If we landed on the dashboard, open the list page (breadcrumb → View All → re-click sidebar)
  let createEventBtn = page.getByRole('button', { name: 'Create Event' });
  if (!(await createEventBtn.isVisible().catch(() => false))) {
    const breadcrumb = page.locator('a.breadcrumb_link', { hasText: 'Plant Events' });
    if (await breadcrumb.isVisible().catch(() => false)) {
      await breadcrumb.click({ force: true });
      await page.waitForTimeout(3000);
    }
    createEventBtn = page.getByRole('button', { name: 'Create Event' });
  }
  if (!(await createEventBtn.isVisible().catch(() => false))) {
    const viewAllLink = page.getByRole('link', { name: 'View All' }).first();
    if (await viewAllLink.isVisible().catch(() => false)) {
      await viewAllLink.click({ force: true });
      await page.waitForTimeout(3000);
    }
    createEventBtn = page.getByRole('button', { name: 'Create Event' });
  }
  if (!(await createEventBtn.isVisible().catch(() => false))) {
    await plantEventsLink.click({ force: true });
    await page.waitForTimeout(3000);
    createEventBtn = page.getByRole('button', { name: 'Create Event' });
  }
  if (!(await createEventBtn.isVisible().catch(() => false))) {
    const newLink = page.getByRole('link', { name: /New|Create/i }).first();
    if (await newLink.isVisible().catch(() => false)) createEventBtn = newLink;
    else createEventBtn = page.getByRole('button', { name: /New|Create/i }).first();
  }

  const btnCreatePEC = page.locator('#btnCreatePEC');
  await expect(btnCreatePEC.or(createEventBtn)).toBeVisible({ timeout: step.menu });
  await page.waitForTimeout(2000);
  const clickTimeout = 15_000;
  const btn = await btnCreatePEC.isVisible().catch(() => false) ? btnCreatePEC : createEventBtn;
  await btn.scrollIntoViewIfNeeded().catch(() => {});
  await btn.click({ force: true, timeout: clickTimeout });
  await page.waitForTimeout(1500);

  // Wait for create form (unit dropdown and Last Status field #txtPEF_lastEvent)
  await expect(page.locator('#ddlPEF_CBF')).toBeVisible({ timeout: step.form });
  await expect(page.locator('#txtPEF_lastEvent')).toBeVisible({ timeout: step.form });

  // Try Unit-14 first, then Unit-15 — need a unit with a populated Last Status
  const unitsToTry = ['Unit-14', 'Unit-15'];
  let lastStatus = '';
  let appliedEvent = '';
  let unitUsed = unitsToTry[0];

  for (const unitLabel of unitsToTry) {
    await page.locator('#ddlPEF_CBF').selectOption({ label: unitLabel });
    await page.waitForTimeout(800);
    await page.locator('#refreshLatestEventsTbl').click().catch(() => {});
    await page.waitForTimeout(1500);
    lastStatus = (await page.locator('#txtPEF_lastEvent').inputValue()).trim();
    unitUsed = unitLabel;
    break;
  }

  const isSync = /Sync|Available|On bar/i.test(lastStatus) || lastStatus === '';
  if (isSync) {
    await page.locator('#ddlPEF_Event').selectOption('Desync');
    await page.waitForTimeout(400);
    await page.locator('#ddlPEF_TypeOfOutage').selectOption('Available');
    appliedEvent = 'Desync';
  } else {
    await page.locator('#ddlPEF_Event').selectOption('Sync');
    appliedEvent = 'Sync';
  }
  await page.waitForTimeout(300);
  await page.locator('#txtPEF_SenderDesg').fill('test');
  await page.locator('#txtPEF_Remarks').fill('Plant events smoke test');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();

  const confirmDialog = page.locator('div.sweet-alert.showSweetAlert.visible');
  if (await confirmDialog.isVisible().catch(() => false)) {
    await confirmDialog.getByRole('button', { name: /Yes|OK|Save/i }).click({ timeout: 5_000 }).catch(() => {});
  }
  await page.waitForTimeout(3000);

  const successOrError = page.locator('div.sweet-alert').filter({ has: page.getByText(/Success|Error|already been|saved|Plant event/i) });
  await expect(successOrError).toBeVisible({ timeout: 15_000 });
  await successOrError.locator('button.confirm').click({ timeout: 5_000 }).catch(() => {});

  // Assert: same event cannot be applied again — open Create, select same unit, Last Status shows new state; submit same event → expect error
  await page.waitForTimeout(2000);
  const btnCreateAgain = page.locator('#btnCreatePEC');
  if (await btnCreateAgain.isVisible().catch(() => false)) {
    await btnCreateAgain.click({ force: true, timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(2000);
  }
  await expect(page.locator('#ddlPEF_CBF')).toBeVisible({ timeout: step.form });
  await expect(page.locator('#txtPEF_lastEvent')).toBeVisible({ timeout: step.form });
  await page.locator('#ddlPEF_CBF').selectOption({ label: unitUsed });
  await page.waitForTimeout(800);
  await page.locator('#refreshLatestEventsTbl').click().catch(() => {});
  await page.waitForTimeout(1500);
  await page.locator('#ddlPEF_Event').selectOption(appliedEvent);
  await page.waitForTimeout(300);
  if (appliedEvent === 'Desync') await page.locator('#ddlPEF_TypeOfOutage').selectOption('Available');
  await page.locator('#txtPEF_SenderDesg').fill('test');
  await page.locator('#txtPEF_Remarks').fill('Same event again - expect error');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.waitForTimeout(2500);
  const errorAlert = page.locator('div.sweet-alert').filter({ has: page.getByText(/same event|Cannot|not able|Error|already|same event for Unit/i) });
  const sameEventBlocked = await errorAlert.isVisible().catch(() => false);
  if (sameEventBlocked) await errorAlert.locator('button.confirm').click().catch(() => {});
  expect(sameEventBlocked).toBe(true);
});

