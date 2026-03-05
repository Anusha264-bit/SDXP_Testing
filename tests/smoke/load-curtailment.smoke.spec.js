import { test, expect } from '@playwright/test';

const BASE_URL = 'http://192.168.152.55';

/** Format Date as DD-MMM-YYYY for app inputs */
function formatDate(d) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-GB', { month: 'short' });
  return `${day}-${month}-${d.getFullYear()}`;
}

/** Unique curtailment dates per run: no duplicate for that month.
 *  curtStart = last day of (current + 2 months), curtChange = 1st of (current + 3 months), curtEnd = 1st of (current + 4 months).
 *  e.g. run in Feb 2026 → 30-Apr-2026, 01-May-2026, 01-Jun-2026.
 */
function getCurtailmentDates() {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const lastDayOfMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  const start = new Date(y, m + 2, lastDayOfMonth(m + 2, y));
  const change = new Date(y, m + 3, 1);
  const end = new Date(y, m + 4, 1);
  return {
    start: formatDate(start),
    change: formatDate(change),
    end: formatDate(end),
    startDate: start,
    changeDate: change,
    endDate: end,
  };
}

/** Set date in jQuery UI datepicker (#ui-datepicker-div): open input, select month/year, click day. */
async function setNotificationDate(page, inputLocator, dateObj) {
  await inputLocator.click();
  await page.waitForTimeout(400);
  const datepicker = page.locator('#ui-datepicker-div');
  const visible = await datepicker.isVisible().catch(() => false);
  if (!visible) {
    const dateStr = formatDate(dateObj);
    await inputLocator.evaluate(
      (el, val) => {
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      },
      dateStr
    );
    return;
  }
  const month = dateObj.getMonth();
  const year = dateObj.getFullYear();
  const dayNum = dateObj.getDate();
  await datepicker.locator('.ui-datepicker-month').selectOption(String(month));
  await datepicker.locator('.ui-datepicker-year').selectOption(String(year));
  await datepicker.getByRole('link', { name: String(dayNum), exact: true }).first().click();
  await page.waitForTimeout(200);
}

test('Load Curtailment: NCC creates Start/Change/End with dynamic dates, IPP achieves with Actual = Notification date', async ({ page }) => {
  test.setTimeout(600_000);

  const dates = getCurtailmentDates();

  // ——— NCC user (Basharat): Login ———
  await page.goto(`${BASE_URL}/Account/Login`);
  await page.getByRole('textbox', { name: 'Email' }).fill('basharat@ntdc.gov.pk');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  await page.goto(`${BASE_URL}/`);
  await expect(page.getByRole('heading', { name: /Basharat Hussain/ })).toBeVisible({ timeout: 30_000 });
  await page.getByText(/CPPA-G Basharat Hussain/).click().catch(() => {});
  await page.waitForTimeout(500);

  // ——— NCC → Load Curtailment (NEW) → Search / Create ———
  await page.getByRole('link', { name: /NCC/ }).click();
  await page.getByRole('link', { name: 'Load Curtailment (NEW)' }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Create' }).click();

  // ——— Create Curtailment Start ———
  await page.locator('#s2id_PowerProducerType').getByRole('link', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Wind', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Power Producer Name*' }).fill('jh');
  await page.locator('#select2-drop').getByText('Jhimpir Power (Private)').click();

  const notifInput = page.getByRole('textbox', { name: 'Notification Date & Time' });
  await notifInput.waitFor({ state: 'visible', timeout: 15_000 });
  await setNotificationDate(page, notifInput, dates.startDate);

  await page.locator('.panel-body').getByRole('cell', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Curtailment Start').click();
  await page.locator('#LoadCurtailmentTo').fill('100');
  await page.locator('#SenderNotes').fill('test ncc curt start ');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, Save it!' }).click({ timeout: 15_000 });
  await expect(page.getByText(/Success! Load Curtailment/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'OK' }).click();

  // ——— Create Change in Curtailment level ———
  await page.getByRole('button', { name: 'Create' }).click();
  await page.locator('#s2id_PowerProducerType').getByRole('link', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Wind', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Power Producer Name*' }).fill('jh');
  await page.locator('#select2-drop').getByText('Jhimpir Power (Private) Limited -- Up Front').click();

  const notifChange = page.getByRole('textbox', { name: 'Notification Date & Time' });
  await notifChange.click();
  await setNotificationDate(page, notifChange, dates.changeDate);

  await page.getByRole('link', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Change in Curtailment level').click();
  await page.locator('#LoadCurtailmentTo').fill('110');
  await page.locator('#SenderNotes').fill('test');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, Save it!' }).click({ timeout: 15_000 });
  await expect(page.getByText(/Success! Load Curtailment/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'OK' }).click();

  // ——— Create Curtailment End ———
  await page.getByRole('button', { name: 'Create' }).click();
  await page.locator('#s2id_PowerProducerType').getByRole('link', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Wind', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Power Producer Name*' }).fill('jh');
  await page.locator('#select2-drop').getByText('Jhimpir Power (Private) Limited -- Up Front').click();

  const notifEnd = page.getByRole('textbox', { name: 'Notification Date & Time' });
  await notifEnd.click();
  await setNotificationDate(page, notifEnd, dates.endDate);

  await page.getByRole('link', { name: 'SELECT' }).click();
  await page.locator('#select2-drop').getByText('Curtailment End').click();
  await page.locator('#SenderNotes').fill('test');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, Save it!' }).click({ timeout: 15_000 });
  await expect(page.getByText(/Success! Load Curtailment/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'OK' }).click();

  // ——— Logout NCC ———
  await page.getByRole('link', { name: 'user_auth' }).click();
  await page.getByRole('link', { name: /Log Out/ }).click();

  // ——— Power plant user (Jhimpir): Login ———
  await page.goto(`${BASE_URL}/Account/Login`);
  await page.getByRole('textbox', { name: 'Email' }).fill('jppl_ipp_op@ntdc.gov.pk');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForTimeout(2000);

  // Change password prompt does not appear every time. When it appears, fill and submit; when it does not, it's the usual email/password login and we go straight to dashboard (same as other specs).
  const changePwdBox = page.getByRole('textbox', { name: 'Enter New Password' });
  try {
    await changePwdBox.waitFor({ state: 'visible', timeout: 5000 });
    await changePwdBox.fill('Npcc@h81');
    await page.getByRole('button', { name: 'Change Password' }).click();
    await page.waitForTimeout(1000);
  } catch {
    // No change-password prompt: simple login as in other tests; continue to dashboard
  }

  await page.getByRole('button', { name: /^Close$/i }).click().catch(() => {});

  await expect(page.getByRole('heading', { name: /Jhimpir Power/ })).toBeVisible({ timeout: 30_000 });
  await page.getByText(/CPPA-G Jhimpir Power/).click().catch(() => {});
  await page.waitForTimeout(500);

  // ——— Load Curtailment → open first Curtailment Start row (edit) ———
  await page.getByRole('link', { name: /NCC/ }).click();
  await page.getByRole('link', { name: 'Load Curtailment (NEW)' }).click();
  await page.waitForTimeout(1000);

  await page.getByRole('gridcell', { name: 'Curtailment Start' }).first().click();
  await page.locator('.vedit').first().click();

  // Power plant: Actual Achievement Date & Time * = Notification Date & Time from NCC
  const notificationDateInput = page.getByRole('textbox', { name: 'Notification Date & Time' });
  await notificationDateInput.waitFor({ state: 'visible', timeout: 15_000 });
  const notificationValue = await notificationDateInput.inputValue();
  const actualAchievementInput = page.getByRole('textbox', { name: 'Actual Achievement Date &' });
  await actualAchievementInput.waitFor({ state: 'visible', timeout: 10_000 });
  await actualAchievementInput.fill(notificationValue.trim());

  await page.getByRole('textbox', { name: 'No. of WTG under FO *' }).fill('5');
  await page.getByRole('textbox', { name: 'No. of WTG under SO *' }).fill('5');
  await page.getByRole('textbox', { name: 'Load Achieved as per Despatch' }).fill('5');
  await page.getByRole('textbox', { name: 'Spot MW (before) *' }).fill('5');
  await page.getByRole('textbox', { name: 'Availability as per Wind' }).fill('5');
  await page.getByRole('textbox', { name: 'No. of WTGs in Operation Prior to new instruction *' }).fill('5');
  await page.getByRole('textbox', { name: 'No. of WTGs in Operation After Despatch instruction fulfilled *' }).fill('5');
  await page.getByRole('textbox', { name: 'Spot Wind Speed (m/s) *' }).fill('5');
  await page.getByRole('textbox', { name: 'Receiver Name' }).fill('tt');
  await page.getByRole('textbox', { name: 'Receiver Designation' }).fill('t');
  await page.locator('#ReceiverNotes').fill('test');

  await page.getByRole('button', { name: 'Acknowledge & Achieve' }).click();
  await page.getByRole('button', { name: 'Yes, Save it!' }).click({ timeout: 15_000 });
  await expect(page.getByText(/Success! Load Curtailment/)).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'OK' }).click();
});
