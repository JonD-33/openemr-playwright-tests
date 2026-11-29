import { expect, type Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  get username() {
    return this.page.locator('#authUser');
  }
  get password() {
    return this.page.locator('#clearPass');
  }
  get submit() {
    return this.page.locator('#login-button');
  }
  get error() {
    return this.page.getByText('Invalid username or password');
  }

  async goto() {
    await this.page.goto('/interface/login/login.php?site=default');
    await expect(this.username).toBeVisible();
  }

  async login(user: string, pass: string) {
    await this.username.fill(user);
    await this.password.fill(pass);
    await this.submit.click();
  }
}
