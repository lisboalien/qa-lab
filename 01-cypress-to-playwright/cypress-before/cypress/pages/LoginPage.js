import { ROUTES } from '../support/routes';

class LoginPage {
  get emailInput() {
    return cy.getByDataTest('email');
  }

  get passwordInput() {
    return cy.getByDataTest('password');
  }

  get submitButton() {
    return cy.getByDataTest('login-submit');
  }

  get error() {
    return cy.getByDataTest('login-error');
  }

  get emailError() {
    return cy.getByDataTest('email-error');
  }

  get passwordError() {
    return cy.getByDataTest('password-error');
  }

  visit() {
    cy.visit(ROUTES.login);
  }

  // Page-ready check, not a test assertion.
  waitUntilOpen() {
    this.submitButton.should('be.visible');
  }

  signIn({ email, password }) {
    this.emailInput.type(email);
    this.passwordInput.type(password, { log: false });
    this.submit();
  }

  submit() {
    this.submitButton.click();
  }
}

export default new LoginPage();
