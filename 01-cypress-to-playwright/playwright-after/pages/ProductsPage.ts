import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../data/routes';
import { TEXTS } from '../data/texts';

export class ProductsPage {
  readonly productNames: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly emptyState: Locator;

  constructor(private readonly page: Page) {
    this.productNames = page.getByTestId('product-name');
    this.searchInput = page.getByRole('textbox', { name: 'Search' });
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.emptyState = page.getByText(TEXTS.products.none);
  }

  async goto() {
    await this.page.goto(ROUTES.home);
  }

  /** The first list must be on screen before a search: if it arrives late, the app overwrites the results. */
  async waitForProducts() {
    await this.productNames.first().waitFor(); // any product will do
  }

  async search(term: string) {
    await this.waitForProducts();
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  async openProduct(name: string) {
    await this.page.getByRole('heading', { name, exact: true }).click();
  }
}
