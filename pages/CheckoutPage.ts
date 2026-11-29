import { expect, type Frame, type Page } from '@playwright/test';
import { AppShell } from './AppShell';

/** Fees > Checkout (pos_checkout.php): the bill for the patient's open visit. */
export class CheckoutPage {
  constructor(private readonly page: Page) {}

  private frame(): Frame {
    const frame = this.page.frames().find((f) => f.url().includes('pos_checkout.php'));
    if (!frame) throw new Error('checkout is not open');
    return frame;
  }

  async open() {
    await new AppShell(this.page).openMenu('Fees', 'Checkout');
    await expect.poll(() => this.page.frames().some((f) => f.url().includes('pos_checkout.php'))).toBe(true);
    await expect(this.frame().getByText(/^Patient Checkout - /)).toBeVisible();
  }

  heading() { return this.frame().getByText(/^Patient Checkout - /); }
  lineDescription(i: number) { return this.frame().locator(`input[name="line[${i}][description]"]`); }
  lineUnits(i: number) { return this.frame().locator(`input[name="line[${i}][units]"]`); }
  lineAmount(i: number) { return this.frame().locator(`input[name="line[${i}][amount]"]`); }
  amountDue() { return this.frame().locator('#form_amount'); }
  discount() { return this.frame().locator('#form_discount'); }

  body() { return this.frame().locator('body'); }

  async payCash(amount: string) {
    const f = this.frame();
    await f.locator('#form_method').selectOption({ label: 'Cash' });
    await this.amountDue().fill(amount);
    await f.locator('#form_save').click();
  }

  /** The receipt replaces the checkout form once a payment is saved. */
  receiptRow(label: 'Total Charges' | 'Balance Due') {
    return this.frame().getByRole('row').filter({ has: this.frame().getByRole('cell', { name: label, exact: true }) });
  }
}
