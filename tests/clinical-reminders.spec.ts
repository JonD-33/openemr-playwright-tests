import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { PatientDashboard } from '../pages/PatientDashboard';
import { dobForAge, newPatient } from '../data/patients';

/**
 * OpenEMR ships preventive-care rules (clinical decision support). When a chart opens,
 * it lists reminders that are due for that patient's age and sex. Getting these wrong
 * means missed screenings, or reminders for tests a patient can't have.
 */
test.describe('Preventive care reminders', () => {
  test('a 41-year-old woman is reminded about mammogram and Pap smear', async ({ page, app, alerts }) => {
    void app;
    await new NewPatientPage(page).register(newPatient({ sex: 'Female', dob: dobForAge(41) }));
    const widget = new PatientDashboard(page).frame.locator('#clinical_reminders_ps_expand');
    await expect(widget).toContainText('Mammogram');
    await expect(widget).toContainText('Pap Smear');
    await expect.poll(() => alerts.join('\n')).toContain('New Due Clinical Reminders');
  });

  test('a 41-year-old man gets no mammogram or Pap smear reminder', async ({ page, app }) => {
    void app;
    await new NewPatientPage(page).register(newPatient({ firstName: 'Sam', sex: 'Male', dob: dobForAge(41) }));
    const widget = new PatientDashboard(page).frame.locator('#clinical_reminders_ps_expand');
    await expect(widget).toContainText('Measurement: Weight');
    await expect(widget).not.toContainText('Mammogram');
    await expect(widget).not.toContainText('Pap Smear');
  });

  test('a child gets no adult cancer screening reminders', async ({ page, app }) => {
    void app;
    const dob = dobForAge(8);
    await new NewPatientPage(page).register(newPatient({ firstName: 'Riley', sex: 'Female', dob }));
    const widget = new PatientDashboard(page).frame.locator('#clinical_reminders_ps_expand');
    await expect(widget).toBeVisible();
    await expect(widget).not.toContainText('Mammogram');
    await expect(widget).not.toContainText('Pap Smear');
  });
});
