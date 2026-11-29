import { test, expect } from '../tests/fixtures';
import { LoginPage } from '../pages/LoginPage';
import { NewPatientPage } from '../pages/NewPatientPage';
import { PatientDashboard } from '../pages/PatientDashboard';
import { AppointmentDialog } from '../pages/AppointmentDialog';
import { EncounterPage } from '../pages/EncounterPage';
import { VitalsForm } from '../pages/VitalsForm';
import { FeeSheet } from '../pages/FeeSheet';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ensureTestFeeCode } from '../pages/FeeCodesPage';
import { USER, PASS } from '../tests/fixtures';
import { newPatient } from '../data/patients';
import { TEST_FEE } from '../data/feeSchedule';
import { uniqueSlot } from '../data/slots';

/**
 * Not a test: walks one made-up patient through the clinic workflow and saves the
 * pictures used in the README to docs/screenshots/. Run with: npm run screenshots
 */
const shot = (name: string) => `docs/screenshots/${name}.png`;

test('README screenshots', async ({ page, alerts }) => {
  void alerts; // accepts OpenEMR's confirm boxes, as in the tests
  test.setTimeout(240_000);
  const patient = newPatient({ firstName: 'Jordan', lastName: 'Sample', dob: '1984-06-15', sex: 'Female' });

  const login = new LoginPage(page);
  await login.goto();
  await login.username.fill(USER);
  await page.screenshot({ path: shot('01-login') });
  await login.login(USER, PASS);

  const { AppShell } = await import('../pages/AppShell');
  await new AppShell(page).waitUntilLoaded();
  await ensureTestFeeCode(page.context());

  const registration = new NewPatientPage(page);
  await registration.open();
  await registration.fill(patient);
  await page.screenshot({ path: shot('02-new-patient-form') });
  await registration.clickCreate();
  await registration.confirmCreate();

  const dashboard = new PatientDashboard(page);
  await dashboard.expectOpenFor(`${patient.firstName} ${patient.lastName}`);
  await expect(page.getByText(`DOB: ${patient.dob}`)).toBeVisible();
  await page.waitForLoadState('networkidle'); // let the dashboard widgets finish loading
  await page.screenshot({ path: shot('03-patient-dashboard') });

  await dashboard.openNewAppointment();
  const appointment = new AppointmentDialog(page);
  const slot = uniqueSlot();
  await appointment.fill({ category: 'Office Visit', ...slot, durationMinutes: '30', comment: 'Annual wellness visit' });
  await page.screenshot({ path: shot('04-book-appointment') });
  await appointment.save();
  await appointment.closeLeftoverDialog();
  await expect(dashboard.appointments).toContainText(slot.date);

  const encounter = new EncounterPage(page);
  await encounter.create('Office Visit', 'Annual wellness visit');
  const vitals = new VitalsForm(await encounter.addForm('Clinical', 'Vitals'));
  await vitals.enter(vitals.weightLb, '154');
  await vitals.enter(vitals.heightIn, '68');
  await vitals.enter(vitals.systolic, '118');
  await vitals.enter(vitals.diastolic, '76');
  await vitals.enter(vitals.pulse, '72');
  await vitals.save();
  await encounter.expectFormListed('Vitals');
  await expect(encounter.summary()).toContainText(/BMI Status:\s*Normal\b/);
  await page.screenshot({ path: shot('05-vitals-saved') });

  await encounter.addForm('Administrative', 'Fee Sheet', 'fee_sheet');
  const feeSheet = new FeeSheet(page);
  await feeSheet.addCode(TEST_FEE.searchType, TEST_FEE.code, TEST_FEE.description);
  await page.screenshot({ path: shot('06-fee-sheet') });
  await feeSheet.save();

  const checkout = new CheckoutPage(page);
  await checkout.open();
  await expect(checkout.amountDue()).toHaveValue('125.00');
  await page.screenshot({ path: shot('07-checkout-bill') });
});
