import { test, expect } from '../fixtures/test';
import { API, API_URL, ROUTES } from '../data/routes';
import { signedInState } from '../data/session';
import { TEXTS } from '../data/texts';
import { customer, unknownUser } from '../data/users';

// These tests are about logging in, so they start without the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test.describe('as a visitor on the login page', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test('signs in with valid credentials', async ({ page, loginPage, accountPage, navBar }) => {
      await loginPage.signIn(customer);

      await expect.soft(page).toHaveURL(ROUTES.account);
      await expect.soft(navBar.userMenu).toBeVisible();
      await expect(accountPage.title).toHaveText(TEXTS.account.title);
    });

    test('shows an error for invalid credentials', async ({ page, loginPage }) => {
      const loginResponse = page.waitForResponse(
        (res) => res.url() === `${API_URL}${API.login}` && res.request().method() === 'POST'
      );
      await loginPage.signIn(unknownUser);

      expect.soft((await loginResponse).status()).toBe(401);
      await expect(loginPage.error).toContainText(TEXTS.login.invalidCredentials);
    });

    test('validates required fields', async ({ loginPage }) => {
      await loginPage.submit();

      await expect.soft(loginPage.passwordError).toHaveText(TEXTS.login.passwordRequired);
      await expect(loginPage.emailError).toHaveText(TEXTS.login.emailRequired);
    });
  });

  test.describe('as a signed-in customer', () => {
    // Logging out revokes the token on the server, so this session must not be the shared one
    // saved by auth.setup.ts.
    test.use({ storageState: ({ accessToken }, use) => use(signedInState(accessToken)) });

    test.beforeEach(async ({ accountPage }) => {
      await accountPage.goto();
    });

    test('logs out', async ({ page, loginPage, accountPage, navBar }) => {
      await navBar.signOut();
      await loginPage.waitUntilOpen();
      await accountPage.goto();

      await expect(page).toHaveURL(ROUTES.login);
    });
  });
});
