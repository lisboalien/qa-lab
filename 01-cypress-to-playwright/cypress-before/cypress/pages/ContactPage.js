import { ROUTES } from '../support/routes';
import navBar from './components/NavBar';

class ContactPage {
  get subjectSelect() {
    return cy.getByDataTest('subject');
  }

  get messageInput() {
    return cy.getByDataTest('message');
  }

  get sendButton() {
    return cy.getByDataTest('contact-submit');
  }

  get subjectError() {
    return cy.getByDataTest('subject-error');
  }

  get messageError() {
    return cy.getByDataTest('message-error');
  }

  // The result banners have no data-test attribute, so they are found by their text.
  banner(text) {
    return cy.contains(text);
  }

  // For a signed-in customer: the form changes once the session loads, so wait for the user menu.
  visit() {
    cy.visit(ROUTES.contact);
    navBar.userMenu.should('be.visible');
  }

  fillForm({ subject, message }) {
    if (subject) this.subjectSelect.select(subject);
    this.messageInput.type(message);
  }

  send() {
    this.sendButton.click();
  }
}

export default new ContactPage();
