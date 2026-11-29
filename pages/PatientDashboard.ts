import { expect, type FrameLocator, type Page } from '@playwright/test';

/** The patient's Medical Record Dashboard plus the patient header above the tabs. */
export class PatientDashboard {
  constructor(private readonly page: Page) {}

  get frame(): FrameLocator {
    return this.page.frameLocator('iframe[name="pat"]');
  }

  /** Patient name and DOB/age shown in the header of the main window. */
  get headerName() {
    return this.page.locator('#attendantData .ptName, #attendantData a').first();
  }
  get header() {
    return this.page.locator('#attendantData');
  }

  get title() {
    return this.frame.getByText(/^Medical Record Dashboard - /);
  }
  get appointments() {
    return this.frame.locator('#appointments_ps_expand');
  }

  async expectOpenFor(fullName: string) {
    await expect(this.frame.getByText(`Medical Record Dashboard - ${fullName}`)).toBeVisible();
  }

  async openNewAppointment() {
    await this.frame.locator('a[onclick="return newEvt()"]').click();
  }
}
