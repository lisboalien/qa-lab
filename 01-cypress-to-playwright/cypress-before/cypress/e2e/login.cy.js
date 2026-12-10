import accountPage from '../pages/AccountPage';
import loginPage from '../pages/LoginPage';
import navBar from '../pages/components/NavBar';
import { ROUTES } from '../support/routes';
import texts from '../fixtures/texts.json';
import { unknownUser } from '../support/users';

describe('Login', () => {
  it('signs in with valid credentials', () => {
    loginPage.visit();
    cy.customer().then((customer) => loginPage.signIn(customer));

    cy.location('pathname').should('eq', ROUTES.account);
    accountPage.title.should('have.text', texts.account.title);
    navBar.userMenu.should('be.visible');
  });

  it('shows an error for invalid credentials', () => {
    loginPage.visit();
    // A user that does not exist: the site locks real accounts after a few failed logins.
    loginPage.signIn(unknownUser());

    loginPage.error.should('be.visible').and('contain', texts.login.invalidCredentials);
    cy.location('pathname').should('eq', ROUTES.login);
  });

  it('validates required fields', () => {
    loginPage.visit();
    loginPage.submit();

    loginPage.emailError.should('contain', texts.login.emailRequired);
    loginPage.passwordError.should('contain', texts.login.passwordRequired);
  });

  it('logs out', () => {
    cy.login();
    accountPage.visit();
    navBar.signOut();

    cy.location('pathname').should('eq', ROUTES.login);
    accountPage.visit();
    cy.location('pathname').should('eq', ROUTES.login);
  });
});
