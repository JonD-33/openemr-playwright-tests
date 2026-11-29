import { expect, type FrameLocator, type Page } from '@playwright/test';
import { waitForDialogToFinishOpening } from './dialogs';

export interface Appointment {
  category: string; // e.g. "Office Visit"
  date: string; // YYYY-MM-DD
  time: string; // 24-hour HH:MM
  durationMinutes: string;
  comment?: string;
}

/** Calendar > add/edit event popup, opened from the patient dashboard. */
export class AppointmentDialog {
  constructor(private readonly page: Page) {}

  get frame(): FrameLocator {
    return this.page.frameLocator('iframe[src*="add_edit_event"]');
  }

  async fill(a: Appointment) {
    const f = this.frame;
    await expect(f.locator('#form_save')).toBeVisible();
    await waitForDialogToFinishOpening(this.page);
    await f.locator('#form_category').selectOption({ label: a.category });
    await f.locator('#form_date').fill(a.date);
    await f.locator('#rballday2').check();

    // The clock format is a site setting: 24-hour by default, 12-hour with an AM/PM box.
    const [hh, mm] = a.time.split(':').map(Number);
    const ampm = f.locator('select[name="form_ampm"]');
    if (await ampm.count()) {
      await f.locator('input[name="form_hour"]').fill(String(((hh + 11) % 12) + 1));
      await ampm.selectOption({ index: hh >= 12 ? 1 : 0 });
    } else {
      await f.locator('input[name="form_hour"]').fill(String(hh));
    }
    await f.locator('input[name="form_minute"]').fill(String(mm).padStart(2, '0'));
    await f.locator('input[name="form_duration"]').fill(a.durationMinutes);
    if (a.comment) await f.locator('input[name="form_comments"]').fill(a.comment);
  }

  /**
   * Save. OpenEMR then opens an "Available Appointments Calendar" popup that checks the
   * slot and saves the appointment. The appointment is saved, but that popup is left on
   * screen empty (FND-003), even when its question is answered at human speed.
   */
  async save() {
    await this.frame.locator('#form_save').click();
    await expect(this.page.locator('iframe[src*="add_edit_event"]')).toHaveCount(0);
  }

  /** Close the empty slot-check dialog if it was left behind, as a user would. */
  async closeLeftoverDialog() {
    const leftover = this.page.locator('.dialogModal', { hasText: 'Available Appointments Calendar' });
    if (await leftover.count()) {
      await leftover.getByRole('button', { name: /close|×/i }).first().click();
      await expect(leftover).toHaveCount(0);
    }
  }
}
