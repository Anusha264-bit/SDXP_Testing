import { test, expect } from '@playwright/test';

/**
 * Despatch (DG sets) – NCC Basharat issues DI for Kohinoor,
 * then Kohinoor user ACKs and applies Full Compliance.
 *
 * Full compliance rules implemented:
 * - Complex Target Demand (MW) with ST  (#txtIDL_targetDemand, NCC side)
 *     == Complex Demand Meet (MW)       (#txtIDL_DEMAND_MEET, IPP side)
 * - Complex Load Achievement Time (without ST)  (#txtIDL_LOAD_ACHIEVE_TIME_CAT2, NCC)
 *     == Complex Actual Load Achievement Time (without ST) (#txtIDL_Actual_Load_Achievement_Time, IPP)
 * - Complex Load Achievement Time (with ST)  (#txtIDL_LOAD_ACHIEVE_TIME_CAT2_ST, NCC)
 *     == Complex Actual Load Achievement Time (with ST) (#txtIDL_Actual_Load_Achievement_Time_ST, IPP)
 */
test('Despatch DG sets: Basharat → Kohinoor full compliance', async ({ page }) => {
  test.setTimeout(300_000);

  let targetWithST = '';
  let loadTimeWithoutST = '';
  let loadTimeWithST = '';

  // --- Login as NCC user Basharat ---
  await page.goto('http://192.168.152.55/Account/Login');
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('basharat@ntdc.gov.pk');
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('N');
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  // --- NCC → Despatch Instructions → Create DG sets DI for Kohinoor ---
  await page.getByRole('link', { name: '' }).click();
  await page.locator('rect').nth(2).click();
  await page.getByRole('link', { name: 'Despatch Instructions' }).click();
  await page.locator('div').filter({ hasText: 'Despatch Instruction Search' }).nth(4).click();
  await page.locator('.form-actions').click();
  await page.getByRole('button', { name: 'Create' }).click();

  await page.getByText('Header Category *').click();
  await page.getByLabel('Category *').selectOption('20'); // DG sets category
  await page.getByLabel('Power Producer *').selectOption('1045'); // Kohinoor

  await page.locator('#mainDiv > div:nth-child(2)').click();
  await page.getByRole('cell', { name: 'SELECT None' }).getByRole('list').click();
  await page.locator('#select2-drop').getByText('Tripping of 500kV Circuit').click();
  await page.locator('#select2-drop-mask').click();

  await page.locator('#txtIDL_Target_No_of_DG').selectOption('1');
  await page.locator('#txtIDL_targetDemand_Without_ST').click();
  await page.locator('#txtIDL_targetDemand_Without_ST').fill('60');
  await page.locator('#txtIDL_targetDemand').click();
  await page.locator('#txtIDL_targetDemand').fill('70');
  await page.locator('#txtIDL_CURRENTLOAD').click();
  await page.locator('#txtIDL_CURRENTLOAD').fill('50');
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').click();
  await page.locator('#txtIDL_CURRENT_No_of_DG').click();
  await page.locator('#txtIDL_CURRENT_No_of_DG').fill('2');
  await page.locator('#txtIDL_CURRENT_No_of_ST').click();
  await page.locator('#txtIDL_CURRENT_No_of_ST').fill('1');
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').click();
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2_ST').click();
  await page.locator('div:nth-child(4)').first().click();
  await page.locator('#prevTxtAreaRemarks').click();
  await page.locator('#prevTxtAreaRemarks').fill('DG sets despatch test');

  // Capture NCC-side values for full compliance rules
  targetWithST = (await page.locator('#txtIDL_targetDemand').inputValue()).trim();
  loadTimeWithoutST = (await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').inputValue()).trim();
  loadTimeWithST = (await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2_ST').inputValue()).trim();

  await page.getByRole('button', { name: 'Submit', exact: true }).click();

  await page.getByRole('heading', { name: 'Despatch Instruction!' }).waitFor({ state: 'visible', timeout: 30_000 });
  const createdDialog = page.getByText(/Despatch Instruction no .* has been CREATED/i);
  await expect(createdDialog).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'OK' }).click();

  // Optional: click row to ensure it appears in list
  await page.getByText('Show 10').click().catch(() => {});

  // --- Logout Basharat ---
  await page.getByRole('link', { name: 'user_auth' }).click();
  await page.getByRole('link', { name: ' Log Out' }).click();

  // --- Login as Kohinoor IPP user ---
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('kohinoor_ipp_op@cppapk.onmicrosoft.com');
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('N');
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  // --- Kohinoor → Despatch Instructions: ACK the DI ---
  await page.getByRole('heading', { name: 'Kohinoor Energy Ltd' }).click();
  await page.getByText('CPPA-G Kohinoor Energy Ltd').click();
  await page.locator('div').filter({ hasText: 'About Central Power' }).nth(1).click();
  await page.getByRole('link', { name: ' NCC ' }).click();
  await page.locator('div').filter({ hasText: 'IPP Dashboard Declarations /' }).nth(2).click();
  await page.getByRole('link', { name: 'Despatch Instructions' }).click();
  await page.locator('div').filter({ hasText: 'Despatch Instruction Search' }).nth(2).click();

  // Pick latest DG sets DI row (gridcell 1 / date / Kohinoor etc.)
  await page.getByRole('gridcell', { name: '1', exact: true }).click();
  await page.getByRole('gridcell', { name: 'Kohinoor Energy Ltd.' }).first().click();

  // ACK
  await page.locator('#btnAckIPPList').click();
  await page.getByRole('button', { name: 'OK' }).click();

  // --- Open DI for Compliance ---
  await page.locator('.vedit').first().click();
  await page.getByText('Header Category * Thermal').click();

  // Apply full compliance rules on IPP side from captured NCC values
  if (targetWithST) {
    await page.locator('#txtIDL_DEMAND_MEET').fill(targetWithST);
  }
  if (loadTimeWithoutST) {
    await page.locator('#txtIDL_Actual_Load_Achievement_Time').fill(loadTimeWithoutST);
  }
  if (loadTimeWithST) {
    await page.locator('#txtIDL_Actual_Load_Achievement_Time_ST').fill(loadTimeWithST);
  }

  await page.locator('.form-actions').click();
  await page.getByRole('button', { name: 'Compliance' }).click();

  // Expect Full Compliance dialog
  await page.getByRole('heading', { name: 'Despatch Instruction!' }).waitFor({ state: 'visible', timeout: 30_000 });
  const fullComplianceDialog = page.getByText(/Despatch Instruction no .* Full Compliance/i);
  await expect(fullComplianceDialog).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'OK' }).click();
});

