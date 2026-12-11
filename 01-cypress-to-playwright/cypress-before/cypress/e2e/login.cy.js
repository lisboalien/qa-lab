import accountPage from '../pages/AccountPage';
import loginPage from '../pages/LoginPage';
import navBar from '../pages/components/NavBar';
import { API, ROUTES } from '../support/routes';
import { withSoftAssertions } from '../support/softAssertions';
import { unknownUser } from '../support/users';
import texts from '../fixtures/texts.json';

describe('Login', () => {
  describe('as a visitor on the login page', () => {
    beforeEach(() => {
      cy.intercept('POST', API.login).as('login');
      loginPage.visit();
    });

    it('signs in with valid credentials', () => {
      cy.customer().then((customer) => loginPage.signIn(customer));

      withSoftAssertions((soft) => {
        cy.location('pathname').should(soft('eq', ROUTES.account));
        navBar.userMenu.should(soft('be.visible'));
        accountPage.title.should('have.text', texts.account.title);
      });
    });

    it('shows an error for invalid credentials', () => {
      // A user that does not exist: the site locks real accounts after a few failed logins.
      loginPage.signIn(unknownUser());

      withSoftAssertions((soft) => {
        cy.wait('@login').should(soft(({ response }) => expect(response.statusCode).to.eq(401)));
        loginPage.error.should('contain', texts.login.invalidCredentials);
      });
    });

    it('validates required fields', () => {
      loginPage.submit();

      withSoftAssertions((soft) => {
        loginPage.passwordError.should(soft('contain', texts.login.passwordRequired));
        loginPage.emailError.should('contain', texts.login.emailRequired);
      });
    });
  });

  describe('as a signed-in customer', () => {
    beforeEach(() => {
      cy.login();
      accountPage.visit();
    });

    it('logs out', () => {
      navBar.signOut();
      loginPage.waitUntilOpen();
      accountPage.visit();

      cy.location('pathname').should('eq', ROUTES.login);
    });
  });
});
