import { test, expect } from '@playwright/test';

const BASE_URL = 'http://192.168.152.55';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(d) {
  const day = pad2(d.getDate());
  const month = d.toLocaleString('en-GB', { month: 'short' });
  const year = d.getFullYear();
  const hh = pad2(d.getHours());
  const mm = pad2(d.getMinutes());
  return `${day}-${month}-${year} ${hh}:${mm}`;
}

async function setDateTimeInput(locator, value) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  await locator.click({ force: true }).catch(() => {});
  await locator.evaluate(
    (el, val) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    value
  );
}

async function confirmContinue(page) {
  const continueBtn = page.getByRole('button', { name: /Continue/i });
  const yesSave = page.getByRole('button', { name: /Yes, Save it!/i });
  if (await continueBtn.isVisible().catch(() => false)) {
    await continueBtn.click({ timeout: 15_000 });
  } else if (await yesSave.isVisible().catch(() => false)) {
    await yesSave.click({ timeout: 15_000 });
  }
}

async function okDialog(page) {
  await page.getByRole('button', { name: /^OK$/i }).click({ timeout: 20_000 });
}

test('FTADL: NCC sends 1st+2nd notice; IPP acknowledges & complies', async ({ page }) => {
  test.setTimeout(600_000);

  const now = new Date();
  const notif1 = new Date(now.getTime() + 2 * 60 * 1000);
  const notif2 = new Date(now.getTime() + 4 * 60 * 1000);

  // ——— NCC (Basharat): login ———
  await page.goto(`${BASE_URL}/Account/Login`);
  await page.getByRole('textbox', { name: 'Email' }).fill('basharat@ntdc.gov.pk');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByText(/CPPA-G Basharat Hussain/i)).toBeVisible({ timeout: 30_000 });

  // ——— NCC → FTADL ———
  await page.getByRole('link', { name: /NCC/ }).click();
  await page.getByRole('link', { name: 'FTADL' }).click();
  await page.waitForTimeout(1000);

  // ——— First failure notice ———
  await page.getByRole('button', { name: 'Create' }).click();
  await page.waitForTimeout(800);

  await page.locator('#ddlFTADL_IPP').selectOption('122267'); // Balloki Power Plant (NPPMCL)

  // Notification Date & Time (make unique each run)
  const notifDateInput = page.locator('#ddlFTADL_Dated');
  if (await notifDateInput.isVisible().catch(() => false)) {
    await setDateTimeInput(notifDateInput, formatDateTime(notif1));
  }

  await page.locator('#ddlFTADL_Demand').fill('100');
  await page.locator('#txtFTADL_Supply').fill('80');

  // Optional: pick related row radio (if table is present)
  const relatedRadio = page.getByRole('row', { name: /Balloki Power Plant.*Full Compliance/i }).getByRole('radio');
  if (await relatedRadio.isVisible().catch(() => false)) {
    await relatedRadio.check();
  }

  await page.locator('#txtFTADL_prevTxtAreaRemarks').fill('FTADL first failure (auto)');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await confirmContinue(page);
  await expect(page.getByText(/FTADL!\s*First failure/i)).toBeVisible({ timeout: 20_000 });
  await okDialog(page);

  // ——— Second failure notice ———
  await page.getByRole('button', { name: 'Create' }).click();
  await page.waitForTimeout(800);

  await page.locator('#ddlFTADL_IPP').selectOption('122267');
  const notifyCount = page.locator('#ddlFTADL_NotifyCount');
  if (await notifyCount.isVisible().catch(() => false)) {
    await notifyCount.selectOption('Second');
  }

  const notifDateInput2 = page.locator('#ddlFTADL_Dated');
  if (await notifDateInput2.isVisible().catch(() => false)) {
    await setDateTimeInput(notifDateInput2, formatDateTime(notif2));
  }

  await page.locator('#ddlFTADL_Demand').fill('100');
  await page.locator('#txtFTADL_Supply').fill('90');
  await page.locator('#txtFTADL_prevTxtAreaRemarks').fill('FTADL second failure (auto)');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await confirmContinue(page);
  await expect(page.getByText(/FTADL!\s*Second failure/i)).toBeVisible({ timeout: 20_000 });
  await okDialog(page);

  // ——— Logout NCC ———
  await page.getByRole('link', { name: 'user_auth' }).click();
  await page.getByRole('link', { name: /Log Out/i }).click();

  // ——— IPP (Balloki): login ———
  await page.getByRole('textbox', { name: 'Email' }).fill('balloki_ipp_op@cppapk.onmicrosoft.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /^Close$/i }).click().catch(() => {});

  await expect(page.getByText(/CPPA-G Balloki Project/i)).toBeVisible({ timeout: 30_000 });
  await page.locator('div').filter({ hasText: 'About Central Power' }).nth(1).click().catch(() => {});

  // ——— IPP → FTADL ———
  await page.getByRole('link', { name: /NCC/ }).click();
  await page.getByRole('link', { name: 'FTADL' }).click();
  await page.waitForTimeout(1200);

  // Helpers to open an item row by count (First/Second) and click edit
  const openAndComply = async (countText) => {
    const row = page.locator('tr').filter({ has: page.getByRole('gridcell', { name: countText }).first() }).first();
    if (await row.count()) {
      await row.getByRole('gridcell', { name: countText }).first().click().catch(() => {});
    } else {
      await page.getByRole('gridcell', { name: countText }).first().click();
    }

    const editBtn = page.locator('.controls .vedit, .controls .EditByAdmin, .vedit').first();
    await editBtn.click({ timeout: 20_000 });

    // Compliance values (keep simple and consistent)
    const mwCmp = page.locator('#txtFTADL_MWcmp');
    if (await mwCmp.isVisible().catch(() => false)) {
      await mwCmp.fill('100');
    }
    const achTime = page.locator('#txtFTADL_AchTimecmp');
    if (await achTime.isVisible().catch(() => false)) {
      const existing = (await achTime.inputValue().catch(() => '')).trim();
      if (!existing) {
        await achTime.fill(formatDateTime(new Date()));
      }
    }

    await page.getByRole('button', { name: /Acknowledge & Compliance/i }).click({ timeout: 20_000 });
    await expect(page.getByText(/FTADL!/i)).toBeVisible({ timeout: 20_000 });
    await okDialog(page);
  };

  // First then Second
  await openAndComply('First');
  await page.waitForTimeout(800);
  await openAndComply('Second');

  // ——— Logout IPP ———
  await page.getByRole('link', { name: 'user_auth' }).click();
  await page.getByRole('link', { name: /Log Out/i }).click();
});

