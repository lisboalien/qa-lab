import { test as base, expect, request, type APIRequestContext } from '@playwright/test';
import { API, API_URL } from '../data/routes';
import { customer } from '../data/users';
import { AccountPage } from '../pages/AccountPage';
import { NavBar } from '../pages/components/NavBar';
import { ContactPage } from '../pages/ContactPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { ProductsPage } from '../pages/ProductsPage';

type Pages = {
  accountPage: AccountPage;
  contactPage: ContactPage;
  loginPage: LoginPage;
  navBar: NavBar;
  productPage: ProductPage;
  productsPage: ProductsPage;
};

type Api = {
  /** API client without a token. */
  anonymousApi: APIRequestContext;
  /** API client authenticated with a bearer token (was cy.apiToken + headers in each call). */
  api: APIRequestContext;
  /** Call it to delete, after the test, every cart the page filled. Also works when the test fails. */
  deleteCartsAfterTest: () => void;
};

export const test = base.extend<Pages & Api>({
  accountPage: async ({ page }, use) => use(new AccountPage(page)),
  contactPage: async ({ page }, use) => use(new ContactPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  navBar: async ({ page }, use) => use(new NavBar(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),

  // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured first argument
  anonymousApi: async ({}, use) => {
    const anonymous = await request.newContext({ baseURL: API_URL });
    await use(anonymous);
    await anonymous.dispose();
  },

  api: async ({ anonymousApi }, use) => {
    const res = await anonymousApi.post(API.login, { data: customer });
    expect(res.status(), await res.text()).toBe(200);
    const { access_token } = (await res.json()) as { access_token: string };

    const api = await request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${access_token}` },
    });
    await use(api);
    await api.dispose();
  },

  deleteCartsAfterTest: async ({ page, anonymousApi }, use) => {
    const carts = new Set<string>();
    await use(() => {
      page.on('request', (req) => {
        const [path, id] = req.url().split(`${API_URL}${API.carts}/`);
        if (path === '' && id) carts.add(id);
      });
    });
    for (const id of carts) {
      const res = await anonymousApi.delete(`${API.carts}/${id}`);
      expect.soft(res.status(), `delete cart ${id}`).toBe(204);
    }
  },
});

export { expect };
