import { test, expect } from '../fixtures/test';
import { ROUTES } from '../data/routes';
import { TEXTS } from '../data/texts';
import { customer, unknownUser } from '../data/users';

// These tests are about logging in, so they start without the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('signs in with valid credentials', async ({ page, loginPage, accountPage, navBar }) => {
    await loginPage.signIn(customer);

    await expect(page).toHaveURL(ROUTES.account);
    await expect(accountPage.title).toHaveText(TEXTS.account.title);
    await expect(navBar.userMenu).toBeVisible();
  });

  test('shows an error for invalid credentials', async ({ page, loginPage }) => {
    await loginPage.signIn(unknownUser);

    await expect(loginPage.error).toContainText(TEXTS.login.invalidCredentials);
    await expect(page).toHaveURL(ROUTES.login);
  });

  test('validates required fields', async ({ loginPage }) => {
    await loginPage.submit();

    await expect(loginPage.emailError).toHaveText(TEXTS.login.emailRequired);
    await expect(loginPage.passwordError).toHaveText(TEXTS.login.passwordRequired);
  });

  test('logs out', async ({ page, loginPage, accountPage, navBar }) => {
    // Logs in through the UI on purpose: logging out revokes the token on the server,
    // so it must not be the shared one saved by auth.setup.ts.
    await loginPage.signIn(customer);
    await expect(page).toHaveURL(ROUTES.account);

    await navBar.signOut();
    await expect(page).toHaveURL(ROUTES.login);

    await accountPage.goto();
    await expect(page).toHaveURL(ROUTES.login);
  });
});
