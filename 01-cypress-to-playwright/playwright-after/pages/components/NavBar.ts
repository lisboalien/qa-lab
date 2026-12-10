import type { Locator, Page } from '@playwright/test';

export class NavBar {
  readonly userMenu: Locator;
  readonly signOutLink: Locator;
  readonly cartQuantity: Locator;

  constructor(page: Page) {
    this.userMenu = page.getByTestId('nav-menu'); // its accessible name is the customer's name
    this.signOutLink = page.getByTestId('nav-sign-out'); // an <a> without href has no link role
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async signOut() {
    await this.userMenu.click();
    await this.signOutLink.click();
  }
}
