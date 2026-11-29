import { defineConfig, devices } from '@playwright/test';

/**
 * OPENEMR_URL   where OpenEMR runs. Default: the local Docker copy from docker-compose.yml.
 *               Public demo: https://demo.openemr.io/openemr
 * OPENEMR_USER  login user name (default admin)
 * OPENEMR_PASS  login password  (default pass)
 */
export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // OpenEMR keeps one session per user, so tests run one at a time
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]],
  use: {
    baseURL: process.env.OPENEMR_URL ?? 'http://localhost:8300',
    viewport: { width: 1400, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 20_000,
    navigationTimeout: 45_000,
  },
  projects: [
    // `npm run screenshots` only: refreshes the pictures in docs/screenshots for the README.
    { name: 'readme-screenshots', testDir: './screenshots', testMatch: /\.shots\.ts$/, use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } } },
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1400, height: 900 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1400, height: 900 } } },
  ],
});
