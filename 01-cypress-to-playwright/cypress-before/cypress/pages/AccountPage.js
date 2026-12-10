import { ROUTES } from '../support/routes';

class AccountPage {
  get title() {
    return cy.getByDataTest('page-title');
  }

  visit() {
    cy.visit(ROUTES.account);
  }
}

export default new AccountPage();
