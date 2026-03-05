import { test, expect } from '@playwright/test';
import { waitForNetworkIdle } from '../helpers/spa-wait.js';

test('EPQL IPP user: Login → Availability Notice → New Availability → set date, Import Last, Submit', async ({ page }) => {
  test.setTimeout(120_000);
  const step = { nav: 45_000, login: 15_000, shell: 12_000, menu: 8_000, list: 12_000, form: 10_000, api: 12_000 };

  await page.goto('http://192.168.152.55/', { timeout: step.nav, waitUntil: 'domcontentloaded' });

  // ——— Login (EPQL: Engro Powergen Qadirpur). If another user is already logged in (e.g. shared storageState), log out first ———
  const emailBox = page.getByPlaceholder('Email');
  const passwordBox = page.getByPlaceholder('Password');
  const loginBtn = page.getByRole('button', { name: 'Login' });

  const alreadyEPQL = await page.getByRole('heading', { name: /Engro Powergen Qadirpur/i }).isVisible().catch(() => false);
  if (!alreadyEPQL) {
    const needsLogin = await emailBox.isVisible().catch(() => false);
    if (!needsLogin) {
      await page.waitForTimeout(500);
      const userMenu = page.locator('.auth-drp .dropdown-toggle');
      if (await userMenu.isVisible().catch(() => false)) {
        await userMenu.click();
        await page.getByRole('link', { name: /Log Out/i }).click();
        await page.waitForTimeout(2000);
      }
    }
    await expect(emailBox).toBeVisible({ timeout: step.login });
    await emailBox.click();
    await emailBox.fill('epql_ipp_op@cppapk.onmicrosoft.com');
    await passwordBox.click();
    await passwordBox.fill('Npcc@h81');
    await loginBtn.click();
    await page.waitForTimeout(1000);
    const closePromptBtn = page.getByRole('button', { name: /^Close$/i });
    if (await closePromptBtn.isVisible().catch(() => false)) {
      await closePromptBtn.click();
      await page.waitForTimeout(300);
    }
  }
  await expect(page.getByRole('heading', { name: /Engro Powergen Qadirpur/i })).toBeVisible({ timeout: step.login });

  const leftSidebar = page.locator('.fixed-sidebar-left');
  await expect(leftSidebar).toBeVisible({ timeout: step.shell });
  await page.locator('.jq-toast-wrap').filter({ has: page.getByRole('heading', { name: 'Welcome to SDXP' }) }).getByText('×').click().catch(() => {});
  await page.waitForTimeout(500);

  const nccLink = page.getByRole('link', { name: /NCC/ });
  await expect(nccLink).toBeVisible({ timeout: step.menu });
  await nccLink.click();
  await expect(page.locator('#cppag_l33')).toBeVisible({ state: 'visible', timeout: step.menu });

  const availabilityNoticeLink = page.getByRole('link', { name: 'Availability Notice' }).first();
  await expect(availabilityNoticeLink).toBeVisible({ timeout: step.menu });

  const listLoaded = page.waitForResponse(
    (resp) => {
      const u = resp.url();
      return resp.status() === 200 && (u.includes('DeclarationOfAvailCapacity') || (u.includes('DAC') && !u.includes('ImportLastDac')));
    },
    { timeout: 15_000 }
  ).catch(() => null);
  await availabilityNoticeLink.scrollIntoViewIfNeeded();
  await availabilityNoticeLink.click({ force: true });
  await listLoaded;
  await page.waitForTimeout(1500);

  await waitForNetworkIdle(page, { idleTimeMs: 600, timeout: 12_000 }).catch(() => {});
  const newAvailabilityBtn = page.locator('#btnCreateDACList');
  let listButtonVisible = await newAvailabilityBtn.isVisible().catch(() => false);
  if (!listButtonVisible) {
    const breadcrumb = page.locator('a.breadcrumb_link', { hasText: 'Availability Notice' });
    if (await breadcrumb.isVisible().catch(() => false)) {
      await breadcrumb.click({ force: true });
      await page.waitForTimeout(800);
      await waitForNetworkIdle(page, { idleTimeMs: 600, timeout: 12_000 }).catch(() => {});
      listButtonVisible = await newAvailabilityBtn.isVisible().catch(() => false);
    }
  }
  if (!listButtonVisible) {
    await availabilityNoticeLink.click({ force: true });
    await page.waitForTimeout(2000);
    await waitForNetworkIdle(page, { idleTimeMs: 600, timeout: 10_000 }).catch(() => {});
  }
  await expect(newAvailabilityBtn).toBeVisible({ timeout: 22_000 });

  await newAvailabilityBtn.click();

  const formHeading = page.getByRole('heading', { name: 'Declaration of Available Capacity' });
  await expect(formHeading).toBeVisible({ timeout: step.form });
  await page.waitForTimeout(800);

  const declarationForInput = page.locator('#txtTargetDate');
  await declarationForInput.scrollIntoViewIfNeeded();
  await declarationForInput.click({ force: true });

  const datepicker = page.locator('#ui-datepicker-div');
  await datepicker.waitFor({ state: 'visible', timeout: step.form });
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayNum = tomorrow.getDate();
  if (tomorrow.getMonth() !== today.getMonth()) {
    await datepicker.locator('a.ui-datepicker-next.ui-corner-all').click();
  }
  await datepicker.getByRole('link', { name: String(dayNum), exact: true }).first().click();

  const importLastBtn = page.locator('#collapse_1 button.btnImprtPre');
  await importLastBtn.click();
  await page.waitForTimeout(2000);

  await page.locator('#txtSENDER_DESIGNATION').fill('t').catch(() => {});
  await page.locator('#txtSENDER_REMARKS').fill('tt').catch(() => {});

  const maxSubmitAttempts = 6;
  let submitted = false;
  let attemptDate = new Date();
  attemptDate.setDate(attemptDate.getDate() + 1);

  for (let attempt = 0; attempt < maxSubmitAttempts && !submitted; attempt++) {
    if (attempt > 0) {
      attemptDate.setDate(attemptDate.getDate() + 1);
      await declarationForInput.scrollIntoViewIfNeeded();
      await declarationForInput.click({ force: true });
      const dp = page.locator('#ui-datepicker-div');
      await dp.waitFor({ state: 'visible', timeout: step.form });
      const day = attemptDate.getDate();
      const month = attemptDate.getMonth();
      const year = attemptDate.getFullYear();
      await dp.locator('.ui-datepicker-month').selectOption(String(month));
      await dp.locator('.ui-datepicker-year').selectOption(String(year));
      await dp.locator(`td[data-month="${month}"][data-year="${year}"] a[data-date="${day}"]`).click();
      await page.waitForTimeout(500);
    }

    await page.getByRole('button', { name: 'Submit' }).click();
    const confirmDialog = page.locator('div.sweet-alert.showSweetAlert.visible');
    await expect(confirmDialog).toBeVisible({ timeout: 15_000 });
    const confirmBtn = confirmDialog.getByRole('button', { name: /Yes|OK|Save/i });
    const submitResponse = page.waitForResponse(
      (resp) => {
        if (resp.request().method() !== 'POST') return false;
        const u = resp.url();
        return u.includes('SubmitDac') || u.includes('DAC_/SubmitDac') || (u.includes('AjaxCall') && u.includes('NPCC'));
      },
      { timeout: 50_000 }
    ).catch(() => null);
    await confirmBtn.click({ timeout: 5_000 });
    await submitResponse;
    await page.waitForTimeout(1500);

    const resultText = /Success!|Error|already been entered|saved Successfully|Record has been saved/i;
    let anyAlert = page.locator('div.sweet-alert').filter({ has: page.getByText(resultText) });
    const visible = await anyAlert.waitFor({ state: 'visible', timeout: 12_000 }).then(() => true).catch(() => false);
    if (!visible) {
      await anyAlert.waitFor({ state: 'attached', timeout: 18_000 });
    }
    const isDuplicateError = await anyAlert.getByText(/already been entered on this date|Declaration of availability has already been entered/i).isVisible().catch(() => false);
    const okBtn = anyAlert.locator('button.confirm');
    const clickOk = () => okBtn.evaluate((el) => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    });
    if (isDuplicateError) {
      await okBtn.click({ force: true, timeout: 5_000 }).catch(clickOk);
      await page.waitForTimeout(800);
      continue;
    }
    await anyAlert.getByText(/success|saved|record/i).waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
    await okBtn.click({ force: true, timeout: 5_000 }).catch(clickOk);
    submitted = true;
    await page.waitForTimeout(1500);
    await page.locator('div.sweet-overlay').waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {});
    const btnClose = page.locator('button.btnClose');
    if (await btnClose.isVisible().catch(() => false)) {
      await btnClose.click().catch(() => {});
      await page.waitForTimeout(2000);
    }
  }
  expect(submitted).toBe(true);
  await expect(page.locator('#btnCreateDACList')).toBeVisible({ timeout: 15_000 });
});
