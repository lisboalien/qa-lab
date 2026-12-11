import contactPage from '../pages/ContactPage';
import navBar from '../pages/components/NavBar';
import productPage from '../pages/ProductPage';
import productsPage from '../pages/ProductsPage';
import { API } from '../support/routes';
import { withSoftAssertions } from '../support/softAssertions';
import contact from '../fixtures/contact.json';
import products from '../fixtures/products.json';
import texts from '../fixtures/texts.json';

describe('Shop', () => {
  beforeEach(() => {
    cy.login();
  });

  describe('on the contact page', () => {
    beforeEach(() => {
      cy.intercept('POST', API.messages).as('sendMessage');
      contactPage.visit();
    });

    // The API cannot delete a message, so every run leaves one on the site.
    it('sends a contact message', () => {
      contactPage.fillForm(contact.valid);
      contactPage.send();

      withSoftAssertions((soft) => {
        cy.wait('@sendMessage')
          .should(soft(({ request }) => expect(request.body.message).to.eq(contact.valid.message)))
          .should(soft(({ response }) => expect(response.statusCode).to.eq(200)));
        contactPage.banner(texts.contact.sent).should('be.visible');
      });
    });

    it('validates the contact form', () => {
      contactPage.fillForm(contact.tooShort);
      contactPage.send();

      withSoftAssertions((soft) => {
        contactPage.messageError.should(soft('contain', texts.contact.messageTooShort));
        cy.get('@sendMessage.all').should(soft('have.length', 0));
        contactPage.subjectError.should('contain', texts.contact.subjectRequired);
      });
    });
  });

  describe('on the contact page, when the server fails', () => {
    beforeEach(() => {
      cy.intercept('POST', API.messages, { statusCode: 500, body: contact.serverError }).as('sendMessage');
      contactPage.visit();
    });

    it('shows an error when the server fails', () => {
      contactPage.fillForm(contact.valid);
      contactPage.send();
      cy.wait('@sendMessage');

      contactPage.banner(contact.serverError.message).should('be.visible');
    });
  });

  describe('on the products page', () => {
    beforeEach(() => {
      productsPage.visit();
    });

    it('searches for a product by name', () => {
      productsPage.search(products.search.term);

      // text() joins the names of all the products, so this also proves that only one is left.
      productsPage.productNames.invoke('text').invoke('trim').should('eq', products.search.result);
    });
  });

  describe('on a product page', () => {
    beforeEach(() => {
      cy.intercept('POST', API.cartItems).as('addToCart');
      productsPage.visit();
      productsPage.openProduct(products.cart.name);
    });

    // The site is shared, so carts are deleted. The URL of the intercepted request is the URL of the cart.
    afterEach(() => {
      cy.get('@addToCart.all').each(({ request }) => {
        cy.request('DELETE', request.url);
      });
    });

    it('adds a product to the cart', () => {
      productPage.setQuantity(products.cart.quantity);
      productPage.addToCart();

      withSoftAssertions((soft) => {
        cy.wait('@addToCart')
          .should(soft(({ request }) => expect(request.body.quantity).to.eq(products.cart.quantity)))
          .should(soft(({ response }) => expect(response.statusCode).to.eq(200)));
        productPage.toast.should(soft('contain', texts.products.addedToCart));
        navBar.cartQuantity.should('have.text', String(products.cart.quantity));
      });
    });
  });

  describe('when there are no products', () => {
    beforeEach(() => {
      // The app lists products with the HTTP QUERY method, not GET.
      cy.intercept('QUERY', API.products, { fixture: 'empty-products.json' }).as('listProducts');
    });

    it('shows the empty state', () => {
      productsPage.visit();
      cy.wait('@listProducts');

      productsPage.emptyState.should('contain', texts.products.none);
    });
  });
});
