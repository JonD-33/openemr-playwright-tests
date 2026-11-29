import { expect, type FrameLocator, type Page } from '@playwright/test';

/**
 * The OpenEMR main window: top menu, global patient search and the tabbed work area.
 * Each tab is an <iframe>; the patient tab is named "pat".
 */
export class AppShell {
  constructor(private readonly page: Page) {}

  get searchBox() {
    return this.page.locator('#anySearchBox');
  }
  get userMenu() {
    return this.page.locator('#username .fa-stack');
  }

  /** The patient tab (search, registration and dashboard all load here). */
  get patientTab(): FrameLocator {
    return this.page.frameLocator('iframe[name="pat"]');
  }

  async waitUntilLoaded() {
    await expect(this.page).toHaveURL(/interface\/main\/tabs\/main\.php/);
    await this.dismissRegistrationPrompt();
    await expect(this.page.locator('.menuLabel', { hasText: /^Calendar$/ }).first()).toBeVisible();
  }

  /** A fresh install asks to register the product; choose "Ask again later" so nothing is sent. */
  async dismissRegistrationPrompt() {
    const later = this.page.getByRole('button', { name: 'Ask again later' });
    try {
      await later.waitFor({ state: 'visible', timeout: 3_000 });
      await later.click();
    } catch {
      // prompt not shown on this server
    }
  }

  /** Open a menu item, for example openMenu('Patient', 'Visits', 'Create Visit'). */
  async openMenu(...path: string[]) {
    const label = (text: string) => this.page.locator('.menuLabel:visible', { hasText: new RegExp(`^${text}$`) }).first();
    const last = path[path.length - 1];
    // Menus open on click and submenus on hover; retry if a click lands while a menu is still animating.
    await expect(async () => {
      if (!(await label(last).isVisible())) {
        await label(path[0]).click();
        for (const step of path.slice(1, -1)) await label(step).hover();
      }
      await label(last).click({ timeout: 5_000 });
      await expect(label(last)).toBeHidden({ timeout: 5_000 });
    }).toPass({ timeout: 40_000 });
  }

  async searchPatients(text: string) {
    await this.searchBox.fill(text);
    await this.searchBox.press('Enter');
    return this.page.frameLocator('iframe[src*="dynamic_finder"]');
  }

  async logout() {
    await this.userMenu.click();
    await this.page.locator('#userdropdown li', { hasText: 'Logout' }).click();
  }
}
