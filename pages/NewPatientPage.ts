import { expect, type FrameLocator, type Page } from '@playwright/test';
import type { TestPatient } from '../data/patients';
import { AppShell } from './AppShell';
import { waitForDialogToFinishOpening } from './dialogs';

/** Patient > New/Search: the registration form and its duplicate-check popup. */
export class NewPatientPage {
  private readonly shell: AppShell;
  constructor(private readonly page: Page) {
    this.shell = new AppShell(page);
  }

  get form(): FrameLocator {
    return this.shell.patientTab;
  }

  /** The popup that lists existing patients who look like the one being created. */
  get duplicatePopup(): FrameLocator {
    return this.page.frameLocator('iframe[src*="new_search_popup"]');
  }

  async open() {
    await this.shell.openMenu('Patient', 'New/Search');
    await expect(this.form.locator('#form_lname')).toBeVisible();
  }

  async fill(p: TestPatient) {
    await this.form.locator('#form_fname').fill(p.firstName);
    await this.form.locator('#form_lname').fill(p.lastName);
    await this.form.locator('#form_DOB').fill(p.dob);
    await this.form.locator('#form_sex').selectOption({ label: p.sex });
  }

  async clickCreate() {
    await this.form.locator('#create').click();
  }

  /**
   * Confirm in the duplicate-check popup.
   *
   * OpenEMR opens the popup in a Bootstrap modal with a fade-in. If "Confirm" is
   * clicked while that fade is still running, Bootstrap ignores the request to close
   * the modal, the popup content is removed and the screen is left with an empty
   * dialog (see FND-002 in docs/TEST_RESULTS.md). So wait until the modal has
   * finished opening before clicking, the way a person naturally would.
   */
  async confirmCreate() {
    const confirm = this.duplicatePopup.getByRole('button', { name: 'Confirm Create New Patient' });
    await expect(confirm).toBeVisible();
    await this.waitForDialogToFinishOpening();
    await confirm.click();
    await expect
      .poll(() => this.page.frames().some((f) => f.url().includes('/patient_file/summary/demographics.php')), {
        timeout: 30_000,
      })
      .toBe(true);
  }

  /** Cancel in the duplicate-check popup, so no record is created. */
  async cancelCreate() {
    const cancel = this.duplicatePopup.getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeVisible();
    await this.waitForDialogToFinishOpening();
    await cancel.click();
    await expect(this.page.locator('.dialogModal')).toHaveCount(0);
  }

  private waitForDialogToFinishOpening() {
    return waitForDialogToFinishOpening(this.page);
  }

  async register(p: TestPatient) {
    await this.open();
    await this.fill(p);
    await this.clickCreate();
    await this.confirmCreate();
  }
}
