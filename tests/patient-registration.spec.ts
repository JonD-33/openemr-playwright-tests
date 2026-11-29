import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { PatientDashboard } from '../pages/PatientDashboard';
import { ageToday, newPatient } from '../data/patients';

test.describe('Patient registration', () => {
  test('a new patient opens on their dashboard with the right name, DOB and age', async ({ page, app }) => {
    void app;
    const patient = newPatient();
    await new NewPatientPage(page).register(patient);

    const dash = new PatientDashboard(page);
    await dash.expectOpenFor(`${patient.firstName} ${patient.lastName}`);
    await expect(dash.header).toContainText(`${patient.firstName} ${patient.lastName}`);
    await expect(dash.header).toContainText(`DOB: ${patient.dob}`);
    await expect(dash.header).toContainText(`Age: ${ageToday(patient.dob)}`);
  });

  test('last name is required', async ({ page, app }) => {
    void app;
    const form = new NewPatientPage(page);
    await form.open();
    await form.fill(newPatient({ lastName: '' }));
    await form.clickCreate();
    await expect(form.form.getByText('Last Name is not valid')).toBeVisible();
    await expect(page.locator('iframe[src*="new_search_popup"]')).toHaveCount(0);
  });

  test('first name is required', async ({ page, app }) => {
    void app;
    const form = new NewPatientPage(page);
    await form.open();
    await form.fill(newPatient({ firstName: '' }));
    await form.clickCreate();
    await expect(form.form.getByText('First Name is not valid')).toBeVisible();
    await expect(page.locator('iframe[src*="new_search_popup"]')).toHaveCount(0);
  });

  test('date of birth is required', async ({ page, app }) => {
    void app;
    const form = new NewPatientPage(page);
    await form.open();
    await form.fill(newPatient({ dob: '' }));
    await form.clickCreate();
    await expect(form.form.getByText(/DOB is not valid|Date of Birth is not valid/)).toBeVisible();
    await expect(page.locator('iframe[src*="new_search_popup"]')).toHaveCount(0);
  });

  test('a likely duplicate is shown before a second record is created', async ({ page, app }) => {
    void app;
    const original = newPatient();
    const form = new NewPatientPage(page);
    await form.register(original);

    // Same person entered again at the front desk
    await form.open();
    await form.fill(original);
    await form.clickCreate();
    const popup = form.duplicatePopup;
    await expect(popup.getByText(`${original.lastName}, ${original.firstName}`)).toBeVisible();

    // Front desk cancels, so no duplicate chart is created
    await form.cancelCreate();
    const results = await app.searchPatients(original.lastName);
    await expect(results.getByText(/Showing 1 to 1 of 1 entries/)).toBeVisible();
  });

  test('Confirm creates the patient whatever ID the pop-up gets (FND-005)', async ({ page, app }) => {
    void app;
    test.fail(true, 'Known defect FND-005: when the pop-up ID has a "+" in it, Confirm and Cancel do nothing');
    const form = new NewPatientPage(page);
    await form.open();
    await form.fill(newPatient());
    await form.makeNextPopupIdUnusable();
    await form.clickCreate();

    const confirm = form.duplicatePopup.locator('#confirmCreate');
    await expect(confirm).toBeVisible();
    expect(await form.dialogId(), 'test setup: the pop-up got an ID with "+"').toContain('e+');
    await form.waitUntilPopupReady();
    await confirm.click();
    await expect.poll(() => form.onNewPatientDashboard(), { timeout: 15_000 }).toBe(true);
  });
});
