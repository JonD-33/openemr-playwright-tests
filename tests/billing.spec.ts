import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { EncounterPage } from '../pages/EncounterPage';
import { FeeSheet } from '../pages/FeeSheet';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ensureTestFeeCode } from '../pages/FeeCodesPage';
import { newPatient } from '../data/patients';
import { TEST_FEE } from '../data/feeSchedule';

/** Visit charges flow from the Fee Sheet to the patient's bill at checkout. */
test.describe('Billing', () => {
  test.beforeEach(async ({ page, app }) => {
    void app;
    await ensureTestFeeCode(page.context());
    await new NewPatientPage(page).register(newPatient());
    await new EncounterPage(page).create('Office Visit', 'Billing check');
  });

  async function chargeVisit(page: import('@playwright/test').Page, units: string) {
    await new EncounterPage(page).addForm('Administrative', 'Fee Sheet');
    const feeSheet = new FeeSheet(page);
    await feeSheet.addCode(TEST_FEE.searchType, TEST_FEE.code, TEST_FEE.description);
    // The price comes from the clinic's fee schedule, not from the person entering it.
    await expect(feeSheet.line(0).price).toHaveValue('125');
    await feeSheet.setUnits(0, units);
    await feeSheet.save();
  }

  test('a charged service appears on the bill at the scheduled price', async ({ page }) => {
    await chargeVisit(page, '1');
    const checkout = new CheckoutPage(page);
    await checkout.open();
    await expect(checkout.lineDescription(0)).toHaveValue(TEST_FEE.description);
    await expect(checkout.lineAmount(0)).toHaveValue('125.00');
    await expect(checkout.amountDue()).toHaveValue('125.00');
  });

  test('quantity multiplies the line amount', async ({ page }) => {
    await chargeVisit(page, '2');
    const checkout = new CheckoutPage(page);
    await checkout.open();
    await expect(checkout.lineUnits(0)).toHaveValue('2');
    await expect(checkout.lineAmount(0)).toHaveValue('250.00');
    await expect(checkout.amountDue()).toHaveValue('250.00');
  });

  test('paying in full leaves a zero balance on the receipt', async ({ page }) => {
    await chargeVisit(page, '1');
    const checkout = new CheckoutPage(page);
    await checkout.open();
    await checkout.payCash('125.00');
    await expect(checkout.receiptRow('Total Charges')).toContainText('125.00');
    await expect(checkout.receiptRow('Balance Due')).toContainText('0.00');
  });
});
