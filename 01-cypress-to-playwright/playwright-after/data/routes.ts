// Every URL and path the suite uses, in one place.

export const BASE_URL = 'https://practicesoftwaretesting.com';
export const API_URL = 'https://api.practicesoftwaretesting.com';

/** Where auth.setup.ts saves the signed-in session. */
export const AUTH_FILE = '.auth/customer.json';

export const ROUTES = {
  home: '/',
  login: '/auth/login',
  account: '/account',
  contact: '/contact',
} as const;

/** Paths relative to API_URL. */
export const API = {
  login: '/users/login',
  me: '/users/me',
  messages: '/messages',
  products: '/products',
  productSearch: '/products/search',
  carts: '/carts',
} as const;
