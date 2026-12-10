class ProductPage {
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

  setQuantity(quantity) {
    this.quantityInput.type(`{selectall}${quantity}`);
  }

  addToCart() {
    this.addToCartButton.click();
  }
}

export default new ProductPage();
