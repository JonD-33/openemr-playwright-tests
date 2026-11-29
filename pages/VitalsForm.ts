import { expect, type Frame } from '@playwright/test';

/** The Vitals form inside an encounter. Imperial boxes fill the metric ones and the BMI. */
export class VitalsForm {
  constructor(private readonly frame: Frame) {}

  get weightLb() { return this.frame.locator('#weight_input_usa'); }
  get weightKg() { return this.frame.locator('#weight_input_metric'); }
  get heightIn() { return this.frame.locator('#height_input_usa'); }
  get heightCm() { return this.frame.locator('#height_input_metric'); }
  get bmi() { return this.frame.locator('#BMI_input'); }
  get bmiStatus() { return this.frame.locator('#BMI_status'); }
  get systolic() { return this.frame.locator('#bps_input'); }
  get diastolic() { return this.frame.locator('#bpd_input'); }
  get pulse() { return this.frame.locator('#pulse_input'); }
  get temperatureF() { return this.frame.locator('#temperature_input_usa'); }
  get oxygenSaturation() { return this.frame.locator('#oxygen_saturation_input'); }

  /** Type a value and leave the box, which is what triggers OpenEMR's calculations. */
  async enter(box: ReturnType<VitalsForm['bmi']['first']>, value: string) {
    await box.fill(value);
    await box.blur();
  }

  /** Save, and wait for OpenEMR to close the form and go back to the visit summary. */
  async save() {
    const page = this.frame.page();
    await this.frame.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => page.frames().some((f) => f.url().includes('formname=vitals'))).toBe(false);
  }

  async expectBmi(value: string, status: string) {
    await expect(this.bmi).toHaveValue(value);
    await expect(this.bmiStatus).toHaveValue(status);
  }
}
