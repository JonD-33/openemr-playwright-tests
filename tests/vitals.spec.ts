import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { EncounterPage } from '../pages/EncounterPage';
import { VitalsForm } from '../pages/VitalsForm';
import { AppShell } from '../pages/AppShell';
import { newPatient } from '../data/patients';

/**
 * Vitals and BMI. BMI = weight (lb) / height (in)^2 * 703, banded by OpenEMR 7.0.3 into
 * Underweight (10-18.5], Normal (18.5-25], Normal BL (25-27], Overweight (27-30],
 * Obesity I (30-34], Obesity II (34-42], Obesity III (>42).
 */
async function startVitals(page: import('@playwright/test').Page) {
  await new NewPatientPage(page).register(newPatient());
  const encounter = new EncounterPage(page);
  await encounter.create('Office Visit', 'Annual wellness visit');
  const vitals = new VitalsForm(await encounter.addForm('Clinical', 'Vitals'));
  return { encounter, vitals };
}

test.describe('Vitals', () => {
  test('saved vitals show on the visit and on the patient dashboard', async ({ page, app }) => {
    const { encounter, vitals } = await startVitals(page);
    await vitals.enter(vitals.weightLb, '154');
    await vitals.enter(vitals.heightIn, '68');
    await vitals.enter(vitals.systolic, '118');
    await vitals.enter(vitals.diastolic, '76');
    await vitals.enter(vitals.pulse, '72');

    // The imperial boxes fill in the metric ones as you type.
    await expect(vitals.weightKg).toHaveValue('69.85');
    await expect(vitals.heightCm).toHaveValue('172.72');
    await vitals.save();
    await encounter.expectFormListed('Vitals');

    const visit = encounter.summary();
    await expect(visit).toContainText('Vitals (by Administrator)');
    await expect(visit).toContainText(/Blood Pressure:\s*118\/76/);
    await expect(visit).toContainText(/Weight:\s*154 lb \(69\.85 kg\)/);
    await expect(visit).toContainText(/Pulse:\s*72 per min/);
    await expect(visit).toContainText(/BMI:\s*23 kg\/m\^2/);
    await expect(visit).toContainText(/BMI Status:\s*Normal\b/);

    await app.openMenu('Patient', 'Dashboard');
    const dashboard = new AppShell(page).patientTab.locator('#vitals_ps_expand');
    await expect(dashboard).toContainText(/Blood Pressure:\s*118\/76/);
    await expect(dashboard).toContainText(/BMI Status:\s*Normal\b/);
  });

  const bands = [
    { lb: '110', inches: '68', bmi: '17', status: 'Underweight' },
    { lb: '185', inches: '68', bmi: '28', status: 'Overweight' },
    { lb: '220', inches: '68', bmi: '33', status: 'Obesity I' },
  ];
  for (const band of bands) {
    test(`${band.lb} lb at ${band.inches} in is classed as ${band.status}`, async ({ page, app }) => {
      void app;
      const { encounter, vitals } = await startVitals(page);
      await vitals.enter(vitals.weightLb, band.lb);
      await vitals.enter(vitals.heightIn, band.inches);
      await vitals.save();
      await encounter.expectFormListed('Vitals');
      await expect(encounter.summary()).toContainText(new RegExp(`BMI:\\s*${band.bmi} kg/m\\^2`));
      await expect(encounter.summary()).toContainText(new RegExp(`BMI Status:\\s*${band.status}\\s`));
    });
  }

  test('BMI previews on the form before saving (FND-004)', async ({ page, app }) => {
    // Known defect in OpenEMR 7.0.3: vitals.js compares the hidden field id "weight_input"
    // with "weight_input_usa", so calculateBMI() never runs while typing. BMI is only
    // worked out on the server when the form is saved (covered by the tests above).
    test.fail();
    void app;
    const { vitals } = await startVitals(page);
    await vitals.enter(vitals.weightLb, '154');
    await vitals.enter(vitals.heightIn, '68');
    await expect(vitals.bmi).toHaveValue('23.41', { timeout: 5000 });
  });
});
