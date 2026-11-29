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
    // The form shows before its scripts have loaded; a Create click before then does
    // nothing. Wait for the page to finish loading, as the browser's spinner would show.
    await expect
      .poll(() => this.form.locator('html').evaluate(() => document.readyState), { timeout: 30_000 })
      .toBe('complete');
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
    const confirm = this.duplicatePopup.locator('#confirmCreate');
    await expect(confirm).toBeVisible();
    const id = await this.dialogId();
    if (/[^\w-]/.test(id)) {
      throw new Error(`Duplicate-check pop-up got the unusable ID "${id}", so Confirm can't work (FND-005)`);
    }
    await expect(async () => {
      if (await confirm.isVisible()) {
        await this.waitUntilPopupReady();
        await confirm.click({ timeout: 5_000 });
      }
      await expect.poll(() => this.onNewPatientDashboard(), { timeout: 15_000 }).toBe(true);
    }).toPass({ timeout: 45_000 });
  }

  onNewPatientDashboard() {
    return this.page.frames().some((f) => f.url().includes('/patient_file/summary/demographics.php'));
  }

  /** The random ID OpenEMR gave the newest pop-up window. */
  async dialogId(): Promise<string> {
    return (await this.page.locator('.dialogModal').last().getAttribute('id')) ?? '';
  }

  /**
   * The Confirm button is in the page's HTML before the script it calls has loaded, and the
   * pop-up fades in. Wait for both, the way a person waits for the window to settle.
   */
  async waitUntilPopupReady() {
    const popup = () => this.page.frames().find((f) => f.url().includes('new_search_popup'));
    await expect
      .poll(
        async () =>
          (await popup()
            ?.evaluate(() => document.readyState === 'complete' && typeof (window as { dlgclose?: unknown }).dlgclose === 'function')
            .catch(() => false)) ?? false,
        { timeout: 30_000 },
      )
      .toBe(true);
    await this.waitForDialogToFinishOpening();
  }

  /** Close the duplicate-check pop-up with its red X, which works even when its buttons don't. */
  async closePopupWithX() {
    await this.page.locator('.dialogModal').last().locator('.closeDlgIframe').click();
    await expect(this.page.locator('iframe[src*="new_search_popup"]')).toHaveCount(0, { timeout: 15_000 });
  }

  /**
   * Test hook for FND-005: make OpenEMR's next pop-up get an ID with a "+" in it, as it does
   * by chance about once in 90 pop-ups. It works by fixing the next 8 random numbers that
   * the registration form draws, so it changes nothing else about the app.
   */
  async makeNextPopupIdUnusable() {
    await this.form.locator('html').evaluate(() => {
      const original = Math.random;
      let calls = 0;
      Math.random = () => {
        calls += 1;
        if (calls >= 8) Math.random = original;
        // OpenEMR builds the ID from 8 four-digit hex chunks and turns the 6th into a number.
        // 0.24279 makes that chunk "3e27", which becomes "3e+27".
        return calls === 6 ? 0.24279 : 0.5;
      };
    });
  }

  /** Cancel in the duplicate-check popup, so no record is created. */
  async cancelCreate() {
    const cancel = this.duplicatePopup.getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeVisible();
    await this.waitUntilPopupReady();
    await cancel.click();
    await expect(this.page.locator('.dialogModal')).toHaveCount(0);
  }

  private waitForDialogToFinishOpening() {
    return waitForDialogToFinishOpening(this.page);
  }

  async register(p: TestPatient) {
    await this.open();
    await this.fill(p);
    const popupOpen = () => this.page.locator('iframe[src*="new_search_popup"]').count();
    for (let attempt = 1; ; attempt++) {
      await this.clickCreate();
      // If the duplicate check hasn't opened (a click lost on a slow server), click again.
      try {
        await expect.poll(popupOpen, { timeout: 15_000 }).toBeGreaterThan(0);
      } catch {
        await this.clickCreate();
      }
      try {
        await this.confirmCreate();
        return;
      } catch (error) {
        // No patient exists until Confirm works, so it's safe to close the pop-up with its
        // red X and press Create again, as front-desk staff would (FND-005).
        if (this.onNewPatientDashboard()) return;
        if (attempt === 3) throw error;
        await this.closePopupWithX();
      }
    }
  }
}
