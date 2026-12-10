import accountPage from '../pages/AccountPage';
import loginPage from '../pages/LoginPage';
import navBar from '../pages/components/NavBar';
import { ROUTES } from '../support/routes';
import { withSoftAssertions } from '../support/softAssertions';
import texts from '../fixtures/texts.json';
import { unknownUser } from '../support/users';

describe('Login', () => {
  it('signs in with valid credentials', () => {
    loginPage.visit();
    cy.customer().then((customer) => loginPage.signIn(customer));

    withSoftAssertions((soft) => {
      cy.location('pathname').should(soft('eq', ROUTES.account));
      navBar.userMenu.should(soft('be.visible'));
      accountPage.title.should('have.text', texts.account.title);
    });
  });

  it('shows an error for invalid credentials', () => {
    loginPage.visit();
    // A user that does not exist: the site locks real accounts after a few failed logins.
    loginPage.signIn(unknownUser());

    withSoftAssertions((soft) => {
      loginPage.error.should('contain', texts.login.invalidCredentials);
      cy.location('pathname').should(soft('eq', ROUTES.login));
    });
  });

  it('validates required fields', () => {
    loginPage.visit();
    loginPage.submit();

    withSoftAssertions((soft) => {
      loginPage.passwordError.should(soft('contain', texts.login.passwordRequired));
      loginPage.emailError.should('contain', texts.login.emailRequired);
    });
  });

  it('logs out', () => {
    cy.login();
    accountPage.visit();

    withSoftAssertions((soft) => {
      navBar.signOut();
      cy.location('pathname').should(soft('eq', ROUTES.login));

      accountPage.visit();
      cy.location('pathname').should('eq', ROUTES.login);
    });
  });
});
