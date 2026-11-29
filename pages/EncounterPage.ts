import { expect, type Frame, type FrameLocator, type Page } from '@playwright/test';
import { AppShell } from './AppShell';

/** Patient > Visits > Create Visit, and the encounter screen that follows. */
export class EncounterPage {
  constructor(private readonly page: Page) {}

  private get encTab(): FrameLocator {
    return this.page.frameLocator('iframe[name="enc"]');
  }

  /** The encounter summary page (forms.php), nested inside the encounter tab. */
  private formsFrame(): Frame {
    const frame = this.page.frames().find((f) => f.url().includes('/patient_file/encounter/forms.php'));
    if (!frame) throw new Error('encounter screen is not open');
    return frame;
  }

  async create(category: string, reason: string) {
    // On a slow server the new-visit form sometimes doesn't open from the first menu
    // click, so open it again if it hasn't appeared.
    await expect(async () => {
      await new AppShell(this.page).openMenu('Patient', 'Visits', 'Create Visit');
      await expect(this.encTab.locator('#pc_catid')).toBeVisible({ timeout: 15_000 });
    }).toPass({ timeout: 60_000 });
    await this.encTab.locator('#pc_catid').selectOption({ label: category });
    await this.encTab.locator('#reason').fill(reason);
    await this.encTab.locator('#saveEncounter').click();
    await expect.poll(() => this.page.frames().some((f) => f.url().includes('/patient_file/encounter/forms.php'))).toBe(true);
    await expect(this.formsFrame().getByText(`Reason For Visit - ${reason}`)).toBeVisible();
  }

  /** formName is OpenEMR's internal name for the form, e.g. vitals or fee_sheet. */
  async addForm(menu: string, form: string, formName = form.toLowerCase().replace(/ /g, '_')): Promise<Frame> {
    const forms = this.formsFrame();
    await forms.locator(`#category_${menu}`).click();
    await forms.locator(`.dropdown-menu[aria-labelledby="category_${menu}"] .dropdown-item`, { hasText: new RegExp(`^${form}$`) }).click();
    let found: Frame | undefined;
    await expect.poll(() => (found = this.page.frames().find((f) => f.url().includes(`load_form.php?formname=${formName}`)))).toBeTruthy();
    return found!;
  }

  /** The text of the encounter summary, where saved forms are listed. */
  summary() {
    return this.formsFrame().locator('body');
  }

  /**
   * Wait for a saved form to be listed on the encounter summary. Chromium and Firefox
   * refresh the summary by themselves after a save; in Playwright's WebKit it kept showing
   * the old list (OBS-001), so if the form is not listed after a few seconds the summary is
   * reloaded, as a user would press refresh. The saved data is the same either way.
   */
  async expectFormListed(formTitle: string) {
    const heading = () => this.formsFrame().getByText(`${formTitle} (by `);
    try {
      await expect(heading()).toBeVisible({ timeout: 5_000 });
    } catch {
      await this.formsFrame().goto(this.formsFrame().url());
      await expect(heading()).toBeVisible();
    }
  }
}
