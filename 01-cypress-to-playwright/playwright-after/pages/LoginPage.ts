import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../data/routes';
import type { Credentials } from '../data/users';

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly error: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email address');
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.submitButton = page.getByRole('button', { name: 'Login', exact: true });
    // The error messages have no role or label.
    this.error = page.getByTestId('login-error');
    this.emailError = page.getByTestId('email-error');
    this.passwordError = page.getByTestId('password-error');
  }

  async goto() {
    await this.page.goto(ROUTES.login);
  }

  async waitUntilOpen() {
    await this.submitButton.waitFor();
  }

  async signIn({ email, password }: Credentials) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submit();
  }

  async submit() {
    await this.submitButton.click();
  }
}
