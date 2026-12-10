// Cross-cutting commands only. Page actions live in cypress/pages.
import { API, ROUTES } from './routes';

const TOKEN_KEY = 'auth-token'; // where the app keeps its JWT in localStorage

// Shorthand for the app's data-test selector convention.
Cypress.Commands.add('getByDataTest', (name) => cy.get(`[data-test="${name}"]`));

// Yields the credentials of the customer, from the environment.
Cypress.Commands.add('customer', () =>
  cy
    .env(['TOOLSHOP_EMAIL', 'TOOLSHOP_PASSWORD'])
    .then(({ TOOLSHOP_EMAIL, TOOLSHOP_PASSWORD }) => ({ email: TOOLSHOP_EMAIL, password: TOOLSHOP_PASSWORD }))
);

// Yields a bearer token.
Cypress.Commands.add('apiToken', () =>
  cy.customer().then((credentials) => cy.request('POST', API.login, credentials).its('body.access_token'))
);

// Logs in through the API and stores the JWT where the app reads it.
// cy.session caches it; validate() logs in again when the token has expired (after 5 minutes).
Cypress.Commands.add('login', () => {
  cy.session(
    'customer',
    () => {
      cy.apiToken().then((token) => {
        cy.visit(ROUTES.home);
        cy.window().then((win) => win.localStorage.setItem(TOKEN_KEY, token));
      });
    },
    {
      validate() {
        cy.visit(ROUTES.home);
        cy.window().then((win) => {
          const token = win.localStorage.getItem(TOKEN_KEY);
          cy.request({ url: API.me, headers: { Authorization: `Bearer ${token}` } });
        });
      },
    }
  );
});
