import { ROUTES } from '../support/routes';

class ProductsPage {
  get productNames() {
    return cy.getByDataTest('product-name');
  }

  get searchInput() {
    return cy.getByDataTest('search-query');
  }

  get searchButton() {
    return cy.getByDataTest('search-submit');
  }

  get emptyState() {
    return cy.getByDataTest('no-results');
  }

  visit() {
    cy.visit(ROUTES.home);
  }

  // The first list must be on screen before a search: if it arrives late, the app overwrites the results.
  waitForProducts() {
    this.productNames.should('be.visible');
  }

  search(term) {
    this.waitForProducts();
    this.searchInput.type(term);
    this.searchButton.click();
  }

  openProduct(name) {
    this.productNames.contains(name).click();
  }
}

export default new ProductsPage();
