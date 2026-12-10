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

  it('sends a contact message', () => {
    // The API cannot delete a message, so every run leaves one on the site.
    cy.intercept('POST', API.messages).as('sendMessage');
    contactPage.visit();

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
    cy.intercept('POST', API.messages).as('sendMessage');
    contactPage.visit();

    contactPage.fillForm(contact.tooShort);
    contactPage.send();

    withSoftAssertions((soft) => {
      contactPage.messageError.should(soft('contain', texts.contact.messageTooShort));
      contactPage.subjectError.should('contain', texts.contact.subjectRequired);
      cy.get('@sendMessage.all').should(soft('have.length', 0));
    });
  });

  it('shows an error when the server fails', () => {
    cy.intercept('POST', API.messages, { statusCode: 500, body: contact.serverError }).as('sendMessage');
    contactPage.visit();

    contactPage.fillForm(contact.valid);
    contactPage.send();

    cy.wait('@sendMessage');
    withSoftAssertions((soft) => {
      contactPage.banner(contact.serverError.message).should('be.visible');
      contactPage.banner(texts.contact.sent).should(soft('not.exist'));
    });
  });

  it('searches for a product by name', () => {
    productsPage.visit();
    productsPage.search(products.search.term);

    // text() joins the names of all the products, so this also proves that only one is left.
    productsPage.productNames.invoke('text').invoke('trim').should('eq', products.search.result);
  });

  it('adds a product to the cart', () => {
    cy.intercept('POST', API.cartItems).as('addToCart');
    productsPage.visit();

    productsPage.openProduct(products.cart.name);
    productPage.setQuantity(products.cart.quantity);
    productPage.addToCart();

    withSoftAssertions((soft) => {
      cy.wait('@addToCart')
        .should(soft(({ request }) => expect(request.body.quantity).to.eq(products.cart.quantity)))
        .should(soft(({ response }) => expect(response.statusCode).to.eq(200)));
      productPage.toast.should(soft('contain', texts.products.addedToCart));
      navBar.cartQuantity.should('have.text', String(products.cart.quantity));
    });

    // Clean up: the URL of the intercepted request is the URL of the cart.
    // If a check above fails, the cart stays: it is anonymous and affects no other test.
    cy.get('@addToCart').its('request.url').then((cartUrl) => cy.request('DELETE', cartUrl));
  });

  it('shows the empty state', () => {
    // The app lists products with the HTTP QUERY method, not GET.
    cy.intercept('QUERY', API.products, { fixture: 'empty-products.json' }).as('listProducts');
    productsPage.visit();

    cy.wait('@listProducts');
    withSoftAssertions((soft) => {
      productsPage.emptyState.should('contain', texts.products.none);
      productsPage.productNames.should(soft('not.exist'));
    });
  });
});
