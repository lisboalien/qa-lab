class NavBar {
  get userMenu() {
    return cy.getByDataTest('nav-menu');
  }

  get signOutLink() {
    return cy.getByDataTest('nav-sign-out');
  }

  get cartQuantity() {
    return cy.getByDataTest('cart-quantity');
  }

  signOut() {
    this.userMenu.click();
    this.signOutLink.click();
  }
}

export default new NavBar();
