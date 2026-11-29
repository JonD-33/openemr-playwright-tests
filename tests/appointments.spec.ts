import { test, expect } from './fixtures';
import { NewPatientPage } from '../pages/NewPatientPage';
import { PatientDashboard } from '../pages/PatientDashboard';
import { AppointmentDialog } from '../pages/AppointmentDialog';
import { newPatient } from '../data/patients';
import { uniqueSlot } from '../data/slots';

test.describe('Scheduling', () => {
  test('an appointment booked from the chart shows under Future Appointments', async ({ page, app, alerts }) => {
    void app;
    await new NewPatientPage(page).register(newPatient());
    const dash = new PatientDashboard(page);
    await expect(dash.appointments).toContainText('No Appointments');

    await dash.openNewAppointment();
    const dialog = new AppointmentDialog(page);
    const slot = uniqueSlot();
    await dialog.fill({ category: 'Office Visit', ...slot, durationMinutes: '30', comment: 'Annual wellness visit' });
    await dialog.save();
    await dialog.closeLeftoverDialog();
    // The test clinic has no provider office hours set up, so OpenEMR asks before booking.
    // The fixture answers OK, as the front desk would.
    expect(alerts).toContain('Provider not available, use it anyway?');

    await expect(dash.appointments).toContainText(slot.date);
    await expect(dash.appointments).toContainText(slot.time);
    await expect(dash.appointments).toContainText('Office Visit');
  });

  test('saving an appointment leaves no empty dialog on screen', async ({ page, app }) => {
    test.fail(true, 'Known defect FND-003: the slot-check popup is left on screen, empty, after the appointment saves');
    void app;
    await new NewPatientPage(page).register(newPatient());
    const dash = new PatientDashboard(page);
    await dash.openNewAppointment();
    const dialog = new AppointmentDialog(page);
    await dialog.fill({ category: 'Office Visit', ...uniqueSlot(), durationMinutes: '15' });
    await dialog.save();
    await expect(page.locator('.dialogModal')).toHaveCount(0, { timeout: 5_000 });
  });
});
