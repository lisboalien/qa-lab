import { API } from '../support/routes';
import { withSoftAssertions } from '../support/softAssertions';
import contact from '../fixtures/contact.json';
import products from '../fixtures/products.json';
import texts from '../fixtures/texts.json';

describe('Shop API', () => {
  describe('without a token', () => {
    it('rejects requests without a token', () => {
      withSoftAssertions((soft) => {
        cy.request({ url: API.me, failOnStatusCode: false })
          .should(soft(({ body }) => expect(body.message).to.eq(texts.api.unauthorized)))
          .its('status')
          .should('eq', 401);
      });
    });

    it('searches products', () => {
      const { term } = products.apiSearch;

      withSoftAssertions((soft) => {
        cy.request({ url: API.productSearch, qs: { q: term } })
          .its('body.data')
          .should(soft((found) => expect(found).to.not.be.empty))
          .should(soft((found) => expect(found.filter(({ price }) => typeof price !== 'number')).to.be.empty))
          .then((found) => found.map(({ name }) => name.toLowerCase()).filter((name) => !name.includes(term)))
          .should('be.empty'); // no product that does not match
      });
    });

    it('returns validation errors', () => {
      withSoftAssertions((soft) => {
        cy.request({ method: 'POST', url: API.messages, body: {}, failOnStatusCode: false })
          .should(soft(({ status }) => expect(status).to.eq(422)))
          .its('body')
          .should('have.all.keys', contact.requiredFields);
      });
    });
  });

  describe('with the token of a customer', () => {
    beforeEach(() => {
      cy.customer().its('email').as('email');
      cy.apiToken().as('token');
    });

    it('returns the logged-in customer', () => {
      cy.get('@email').then((email) => {
        cy.get('@token').then((token) => {
          // cy.request already fails on any status that is not 2xx or 3xx.
          cy.request({ url: API.me, headers: { Authorization: `Bearer ${token}` } })
            .its('body.email')
            .should('eq', email);
        });
      });
    });
  });
});
