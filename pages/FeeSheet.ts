import { expect, type Frame, type Page } from '@playwright/test';

// Not just "fee_sheet": the help panel's frame (fee_sheet_help.php) matches that too.
const isFeeSheet = (f: Frame) => /formname=fee_sheet|\/forms\/fee_sheet\//.test(f.url());

/** The Fee Sheet form inside an encounter, where charges for the visit are entered. */
export class FeeSheet {
  constructor(private readonly page: Page) {}

  /** The fee sheet reloads itself after each search, so look its frame up every time. */
  private frame(): Frame {
    const frame = this.page.frames().find(isFeeSheet);
    if (!frame) throw new Error('fee sheet is not open');
    return frame;
  }

  async addCode(searchType: string, code: string, description: string) {
    await this.frame().locator(`input[name=search_type][value="${searchType}"]`).check();
    await this.frame().locator('input[name=search_term]').fill(code);
    await this.frame().locator('input[name=bn_search]').click();
    // Picking a search result adds it as a line on the fee sheet.
    const option = `${code} ${description}`;
    await expect.poll(async () => {
      try { return await this.frame().locator('select[name=search_results] option', { hasText: option }).count(); }
      catch { return 0; }
    }).toBe(1);
    await this.frame().locator('select[name=search_results]').selectOption({ label: option });
    await expect.poll(async () => {
      try { return await this.frame().getByRole('cell', { name: description, exact: true }).count(); }
      catch { return 0; }
    }).toBe(1);
  }

  line(index: number) {
    const f = this.frame();
    return {
      price: f.locator(`input[name="bill[${index}][price]"]`),
      units: f.locator(`input[name="bill[${index}][units]"]`),
    };
  }

  /**
   * Set the quantity on a line. The fee sheet posts and reloads itself after a code is
   * picked, and typing that lands before the reload is lost, so check it stuck.
   */
  async setUnits(index: number, units: string) {
    await expect(async () => {
      await this.line(index).units.fill(units);
      await this.page.waitForTimeout(1000);
      expect(await this.line(index).units.inputValue()).toBe(units);
    }).toPass({ timeout: 20_000 });
  }

  async save() {
    await this.frame().locator('button[name=bn_save]').click();
    await expect.poll(() => this.page.frames().some(isFeeSheet)).toBe(false);
  }
}
