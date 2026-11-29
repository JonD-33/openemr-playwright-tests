import { expect, type BrowserContext } from '@playwright/test';
import { TEST_FEE } from '../data/feeSchedule';

/**
 * Admin > Coding > Codes (superbill_custom_full.php). Opened in its own tab so the
 * main OpenEMR window keeps its place. Adds the test fee code once; later runs reuse it.
 */
export async function ensureTestFeeCode(context: BrowserContext) {
  const page = await context.newPage();
  try {
    await page.goto('/interface/patient_file/encounter/superbill_custom_full.php');
    const search = async () => {
      // The list only searches the code types picked in its filter box.
      await page.locator('select[name="filter[]"]').selectOption({ label: TEST_FEE.codeType });
      await page.locator('input[name=search]').fill(TEST_FEE.code);
      // The search reloads the page; wait for the new results before reading them.
      await Promise.all([page.waitForEvent('load'), page.locator('input[name=go]').click()]);
    };
    await search();
    const listed = page.getByRole('cell', { name: TEST_FEE.description, exact: true });
    if (await listed.count() > 0) return;

    await page.locator('#code_type').selectOption({ label: TEST_FEE.codeType });
    await page.locator('input[name=code]').fill(TEST_FEE.code);
    await page.locator('input[name=code_text]').fill(TEST_FEE.description);
    await page.locator('input[name="fee[standard]"]').fill(TEST_FEE.price);
    await Promise.all([page.waitForEvent('load'), page.getByText('[Add as New]').click()]);
    await search();
    await expect(listed.first()).toBeVisible();
  } finally {
    await page.close();
  }
}
