import { API } from '../support/routes';
import products from '../fixtures/products.json';
import texts from '../fixtures/texts.json';

describe('Shop API', () => {
  it('rejects requests without a token', () => {
    cy.request({ url: API.me, failOnStatusCode: false }).then(({ status, body }) => {
      expect(status).to.eq(401);
      expect(body.message).to.eq(texts.api.unauthorized);
    });
  });

  it('returns the logged-in customer', () => {
    cy.customer().then(({ email }) => {
      cy.apiToken().then((token) => {
        cy.request({ url: API.me, headers: { Authorization: `Bearer ${token}` } }).then(({ status, body }) => {
          expect(status).to.eq(200);
          expect(body.email).to.eq(email);
        });
      });
    });
  });

  it('searches products', () => {
    const { term } = products.apiSearch;

    cy.request({ url: API.productSearch, qs: { q: term } }).then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body.data).to.have.length.greaterThan(0);
      body.data.forEach((product) => {
        expect(product.name.toLowerCase()).to.contain(term);
        expect(product.price).to.be.a('number');
      });
    });
  });

  it('returns validation errors', () => {
    cy.request({ method: 'POST', url: API.messages, body: {}, failOnStatusCode: false }).then(({ status, body }) => {
      expect(status).to.eq(422);
      expect(body).to.have.all.keys('subject', 'message');
    });
  });
});
