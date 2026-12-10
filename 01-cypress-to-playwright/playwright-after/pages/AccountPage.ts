import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../data/routes';

export class AccountPage {
  readonly title: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
  }

  async goto() {
    await this.page.goto(ROUTES.account);
  }
}
