import { expect, type Locator, type Page } from '@playwright/test';

export class ProductPage {
  readonly increaseQuantityButton: Locator;
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    this.increaseQuantityButton = page.getByTestId('increase-quantity'); // an icon button
    this.quantityInput = page.getByTestId('quantity');
    this.addToCartButton = page.getByRole('button', { name: 'Add to cart' });
    this.toast = page.getByRole('alert');
  }

  async increaseQuantityTo(quantity: number) {
    for (let current = 1; current < quantity; current++) await this.increaseQuantityButton.click();
    // Wait for the clicks to take effect before the caller adds to the cart.
    await expect(this.quantityInput).toHaveValue(String(quantity));
  }

  async addToCart() {
    await this.addToCartButton.click();
  }
}
