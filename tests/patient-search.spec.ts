import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { newPatient, uniqueLastName } from '../data/patients';

test.describe('Finding a patient', () => {
  test('search by last name finds exactly that patient', async ({ page, app }) => {
    const patient = newPatient();
    await new NewPatientPage(page).register(patient);

    const results = await app.searchPatients(patient.lastName);
    await expect(results.getByText(/Showing 1 to 1 of 1 entries/)).toBeVisible();
    const row = results.getByRole('row', { name: new RegExp(`${patient.lastName}, ${patient.firstName}`) });
    await expect(row).toContainText(patient.dob);
  });

  test('a name nobody has returns no matches', async ({ app }) => {
    const results = await app.searchPatients(uniqueLastName('Nobody'));
    await expect(results.getByText(/No matching records found|Showing 0 to 0 of 0 entries/).first()).toBeVisible();
  });
});
