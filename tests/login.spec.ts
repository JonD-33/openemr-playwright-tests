import { test, expect, USER, PASS } from './fixtures';
import { LoginPage } from '../pages/LoginPage';
import { AppShell } from '../pages/AppShell';

test.describe('Login and session', () => {
  test('valid credentials open the main window', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USER, PASS);
    await new AppShell(page).waitUntilLoaded();
  });

  test('wrong password is rejected with a clear message', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USER, 'not-the-password');
    await expect(login.error).toBeVisible();
    await expect(page).toHaveURL(/login\.php/);
  });

  test('unknown user is rejected with the same message', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('no-such-user-xyz', PASS);
    await expect(login.error).toBeVisible();
  });

  test('the app is not reachable without logging in', async ({ page }) => {
    await page.goto('/interface/main/tabs/main.php');
    // OpenEMR answers with a session error page rather than the app (see FND-001 in docs/TEST_RESULTS.md)
    await expect(page.getByText(/Site ID is missing from session data|Invalid username or password|Username/).first()).toBeVisible();
    await expect(page.locator('.menuLabel', { hasText: /^Patient$/ })).toHaveCount(0);
    await expect(page.locator('#anySearchBox')).toHaveCount(0);
  });

  test('after logout, the app needs a new login', async ({ page, app }) => {
    await app.logout();
    await expect(page).toHaveURL(/login\.php/);
    await page.goto('/interface/main/tabs/main.php');
    await expect(page.locator('.menuLabel', { hasText: /^Patient$/ })).toHaveCount(0);
    await expect(page.locator('#anySearchBox')).toHaveCount(0);
  });
});
