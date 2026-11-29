import { test as base, expect } from '@playwright/test';
import { AppShell } from '../pages/AppShell';
import { LoginPage } from '../pages/LoginPage';

export const USER = process.env.OPENEMR_USER ?? 'admin';
export const PASS = process.env.OPENEMR_PASS ?? 'pass';

type Fixtures = {
  /** Text of every browser alert the app showed during the test (they are accepted). */
  alerts: string[];
  /** A logged-in OpenEMR main window. */
  app: AppShell;
};

export const test = base.extend<Fixtures>({
  alerts: async ({ page }, use) => {
    const seen: string[] = [];
    page.on('dialog', async (dialog) => {
      seen.push(dialog.message());
      // A dialog can still be opening as the test closes its page; that's not a failure.
      await dialog.accept().catch(() => {});
    });
    await use(seen);
  },
  app: async ({ page, alerts }, use) => {
    void alerts; // make sure alerts are captured from the start
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USER, PASS);
    const app = new AppShell(page);
    await app.waitUntilLoaded();
    await use(app);
  },
});

export { expect };
