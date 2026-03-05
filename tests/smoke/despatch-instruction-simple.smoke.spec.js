import { test, expect } from '@playwright/test';

// Despatch module end-to-end: NCC Basharat creates a Despatch Instruction,
// then Balloki IPP user acknowledges it and applies compliance.
test('Despatch Instruction: Basharat → Balloki ACK & Compliance', async ({ page }) => {
  await page.goto('http://192.168.152.55/Account/Login');

  // --- Login as NCC user Basharat ---
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('basharat@ntdc.gov.pk');
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('N');
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  // --- Navigate to NCC → Despatch Instructions and create a new DI for Balloki ---
  await page.getByText('CPPA-G Basharat Hussain (Dy.').click();
  await page.locator('div').filter({ hasText: 'ISMO Dashboard Load DrawnMap' }).nth(2).click();
  await page.locator('div').filter({ hasText: 'ISMO Dashboard Load DrawnMap' }).nth(2).click();

  // Use left sidebar NCC → Despatch Instructions links to avoid header overlap
  const leftSidebar = page.locator('div.fixed-sidebar-left');
  const nccSidebarLink = leftSidebar.getByRole('link', { name: /NCC/ });
  await nccSidebarLink.click();
  const despatchSidebarLink = leftSidebar.getByRole('link', { name: 'Despatch Instructions' });
  await despatchSidebarLink.click();

  await page.locator('.panel-heading').click();
  await page.getByText('Search Category *').click();
  await page.locator('.panel-body > div:nth-child(2)').click();
  // Explicitly click the \"Create\" button on Despatch Instruction creation page (#btnCreate)
  const createBtn = page.locator('#btnCreate');
  await expect(createBtn).toBeVisible({ timeout: 15_000 });
  await createBtn.click();
  await page.getByText('Category *').click();
  await page.getByText('Power Producer *').click();
  await page.getByLabel('Power Producer *').selectOption('122267'); // Balloki
  await page.getByText('Producer Site *').click();
  await page.getByText('Out of Merit Generation').click();
  await page.getByRole('textbox', { name: 'Out of Merit Generation' }).click();
  await page.locator('#select2-drop').getByText('AC+DC Section/Corridor').click();
  await page.locator('#select2-drop-mask').click();
  await page.getByText('Demand Type *').click();
  await page.locator('#ddlDT').selectOption('Sync');
  await page.locator('#ddlDT').selectOption('Desync');
  await page.locator('#Dddl_Unit').selectOption('9924');
  await page.locator('#txt_DTarget_Demand').click();
  await page.locator('#txt_DTarget_Demand').fill('50');
  await page.locator('#txt_DLoad_Achieve').click();
  await page.locator('#txt_DLoad_Achieve_Date_Time').click();
  await page.getByRole('button', { name: '+' }).click();
  await page.locator('#tblMultircdD').getByRole('cell', { name: 'Unit-2' }).click();
  await page.getByRole('cell', { name: '50', exact: true }).click();
  await page.getByRole('cell', { name: 'Unit-2 50 35 02-Mar-2026 11:' }).locator('#th_dunit').click();
  await page.locator('#tblMultircdD').getByRole('cell', { name: 'Unit-2' }).click();
  await page.getByRole('columnheader', { name: 'Current Load' }).click();
  await page.getByRole('cell', { name: '50', exact: true }).click();
  await page.getByRole('columnheader', { name: 'NTDS (Mins)' }).click();
  await page.getByRole('columnheader', { name: 'NTDS (Mins)' }).click();
  await page.getByRole('columnheader', { name: 'Unit Desync Time' }).click();
  await page.getByRole('cell', { name: '02-Mar-2026 11:03', exact: true }).click();
  await page.locator('#txtIDL_targetDemand').click();
  await page.locator('#txtIDL_targetDemand').fill('0');
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').click();
  await page.locator('#prevTxtAreaRemarks').click();
  await page.locator('#prevTxtAreaRemarks').click();
  await page.locator('#prevTxtAreaRemarks').fill('test');
  await page.getByRole('button', { name: 'Submit & Add More' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.locator('#tr_IDL').getByRole('cell', { name: '0', exact: true }).click();
  await page.locator('#Dddl_Unit').selectOption('9928');
  await page.locator('#txt_DTarget_Demand').click();
  await page.getByRole('columnheader', { name: '35' }).click();
  await page.getByRole('columnheader', { name: '35' }).click();
  await page.locator('#txt_DLoad_Achieve_Date_Time').click();
  await page.getByRole('button', { name: '+' }).click();
  await page.locator('#tblMultircdD').getByRole('cell', { name: 'HRSG-2' }).click();
  await page.getByRole('cell', { name: '35' }).nth(2).click();
  await page.locator('#txtIDL_targetDemand').click();
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').click();
  await page.locator('#aux_services > .tab0').click();
  await page.locator('#prevTxtAreaRemarks').click();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('heading', { name: 'Despatch Instruction!' }).click();
  await page.getByText('Despatch Instruction no').click();
  await page.getByText('Despatch Instruction! Despatch Instruction no 145816 has been CREATED').click();
  await page.getByText('Despatch Instruction! Despatch Instruction no 145816 has been CREATED').click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.getByText('Show 102550100150250500All entries Search: RefreshSr#Notification Date &').click();
  await page.getByRole('gridcell', { name: 'Balloki Power Plant (NPPMCL)' }).first().click();
  await page.getByRole('gridcell', { name: 'Unit-' }).first().click();
  await page.getByRole('gridcell', { name: '-Mar-2026 11:03' }).first().click();

  // --- Logout Basharat ---
  await page.getByRole('link', { name: 'user_auth' }).click();
  await page.getByRole('link', { name: ' Log Out' }).click();

  // --- Login as Balloki IPP user ---
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('balloki_ipp_op@cppapk.onmicrosoft.com');
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('N');
  await page.getByRole('textbox', { name: 'Password' }).press('CapsLock');
  await page.getByRole('textbox', { name: 'Password' }).fill('Npcc@h81');
  await page.getByRole('button', { name: 'Login' }).click();

  // --- Navigate to IPP → Despatch Instructions, ACK and apply Compliance ---
  await page.locator('div').filter({ hasText: 'About Central Power' }).nth(1).click();
  await page.getByText('CPPA-G Balloki Project (').click();
  await page.locator('div').filter({ hasText: 'About Central Power' }).nth(1).click();
  await page.locator('.panel-heading').click();
  await page.locator('div').filter({ hasText: 'IPP Dashboard Declarations /' }).nth(2).click();
  await page.getByRole('link', { name: ' NCC ' }).click();
  await page.getByRole('link', { name: 'Despatch Instructions' }).click();
  await page.getByRole('link', { name: 'Despatch Instructions' }).nth(1).click();
  await page.locator('.panel-heading').click();
  await page.getByText('Search Category * Thermal}').click();
  await page.getByText('Show 102550100150250500All entries Search: RefreshSr#Notification Date &').click();
  await page.getByRole('gridcell', { name: '-Mar-2026 10:28' }).click();
  await page.getByRole('gridcell', { name: 'Balloki Power Plant (NPPMCL)' }).first().click();
  await page.getByRole('gridcell', { name: 'Balloki Power Plant (NPPMCL)' }).first().click();
  await page.getByRole('gridcell', { name: 'Unit-' }).first().click();
  await page.getByRole('gridcell', { name: 'Desync' }).first().click();
  await page.getByRole('gridcell', { name: 'Desync' }).first().click();
  await page.getByRole('gridcell', { name: 'Desync' }).first().click();
  await page.getByRole('gridcell', { name: '-Mar-2026 11:03' }).first().click();
  await page.getByRole('gridcell', { name: '50', exact: true }).click();
  await page.getByRole('gridcell').filter({ hasText: /^$/ }).nth(1).click();
  await page.getByRole('gridcell', { name: 'Submitted' }).first().click();
  await page.getByRole('columnheader', { name: 'Ack Time: activate to sort' }).click();
  await page.getByRole('row', { name: '1 02-Mar-2026 10:28 Balloki' }).locator('#btnAckIPPList').click();
  await page.getByRole('heading', { name: 'Despatch Instruction!' }).click();
  await page.getByText('Despatch Instruction has been').click();
  await page.getByText('Despatch Instruction! Despatch Instruction has been Acknowledged successfully').click();
  await page.getByRole('button', { name: 'OK' }).click();

  // --- Apply Compliance ---
  await page.locator('.vedit').first().click();
  await page.locator('.panel-heading').click();
  await page.getByText('Header Category * Thermal').click();
  await page.getByRole('columnheader', { name: 'Actual Desync Time' }).click();
  await page.getByRole('row', { name: 'HRSG-2 50 35 02-Mar-2026 11:03', exact: true }).locator('#txt_IPPST').click();
  await page.getByRole('cell', { name: '-Mar-2026 11:03' }).nth(1).click();
  await page.getByRole('cell', { name: '-Mar-2026 11:03' }).nth(1).dblclick();
  await page.locator('body').press('ControlOrMeta+c');
  await page.getByRole('cell', { name: '02-Mar-2026 10:36', exact: true }).locator('#txt_IPPST').dblclick();
  await page.getByRole('cell', { name: '02-Mar-2026 10:36', exact: true }).locator('#txt_IPPST').fill('02-Mar-2026 11:03');
  await page.getByRole('cell', { name: '02-Mar-2026 10:36', exact: true }).locator('#txt_IPPST').click();
  await page.getByRole('row', { name: 'HRSG-2 50 35 02-Mar-2026 11:03 02-Mar-2026 11:03', exact: true }).locator('#txt_IPPST').click();
  await page.locator('div:nth-child(4)').first().click();
  await page.getByRole('row', { name: 'Unit-2 50 35 02-Mar-2026 11:03 02-Mar-2026 11:03', exact: true }).locator('#txt_IPPST').click();
  await page.getByRole('cell', { name: 'Unit Current Load NTDS (Mins' }).click();
  await page.locator('#txtIDL_DEMAND_MEET').click();
  await page.locator('#txtIDL_DEMAND_MEET').fill('0');
  await page.locator('#txtIDL_LOAD_ACHIEVE_TIME_CAT2').click();
  await page.getByRole('cell', { name: 'Complex Load Achievement Time' }).click();
  await page.locator('#txtIDL_Actual_Load_Achievement_Time').dblclick();
  await page.locator('#txtIDL_Actual_Load_Achievement_Time').dblclick();
  await page.locator('#txtIDL_Actual_Load_Achievement_Time').dblclick();
  await page.locator('#txtIDL_Actual_Load_Achievement_Time').fill('02-Mar-2026 11:03');
  await page.getByText('Header Category * Thermal').click();
  await page.getByText('Actual Load Achievement Time without ST *').click();
  await page.getByRole('cell', { name: 'Complex Actual Load' }).click();
  await page.locator('#tr_IDLDM').getByText('Complex', { exact: true }).click();
  await page.getByRole('cell', { name: 'Complex Demand Meet(MW) *' }).click();
  await page.locator('#txtIDL_DEMAND_MEET').click();
  await page.getByRole('cell', { name: 'Complex Actual Load' }).click();
  await page.locator('#txtIDL_Actual_Load_Achievement_Time').click();
  await page.getByRole('button', { name: 'Compliance' }).click();
  await page.getByRole('columnheader', { name: 'STATUS: activate to sort' }).click();
  await page.getByRole('gridcell', { name: 'Full Compliance' }).first().click();
  await page.getByRole('gridcell', { name: '-Mar-2026 10:33' }).click();
});

