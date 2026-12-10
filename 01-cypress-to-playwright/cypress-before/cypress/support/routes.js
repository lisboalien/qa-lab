// Every URL the suite uses, in one place.

export const ROUTES = {
  home: '/',
  login: '/auth/login',
  account: '/account',
  contact: '/contact',
};

const api = (path) => `${Cypress.expose('apiUrl')}${path}`;

export const API = {
  login: api('/users/login'),
  me: api('/users/me'),
  messages: api('/messages'),
  products: api('/products'),
  productSearch: api('/products/search'),
  cartItems: api('/carts/*'), // pattern for cy.intercept
};
