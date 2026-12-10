class ProductPage {
  get increaseQuantityButton() {
    return cy.getByDataTest('increase-quantity');
  }

  get quantityInput() {
    return cy.getByDataTest('quantity');
  }

  get addToCartButton() {
    return cy.getByDataTest('add-to-cart');
  }

  // The toast has no data-test attribute.
  get toast() {
    return cy.getByRole('alert');
  }

  increaseQuantityTo(quantity) {
    Cypress._.times(quantity - 1, () => this.increaseQuantityButton.click());
    // Wait for the clicks to take effect before the caller adds to the cart.
    this.quantityInput.should('have.value', String(quantity));
  }

  addToCart() {
    this.addToCartButton.click();
  }
}

export default new ProductPage();
