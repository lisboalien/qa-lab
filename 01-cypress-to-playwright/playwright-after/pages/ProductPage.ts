import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    this.quantityInput = page.getByTestId('quantity'); // its label is an icon, not text
    this.addToCartButton = page.getByRole('button', { name: 'Add to cart' });
    this.toast = page.getByRole('alert');
  }

  async setQuantity(quantity: number) {
    await this.quantityInput.fill(String(quantity));
  }

  async addToCart() {
    await this.addToCartButton.click();
  }
}
