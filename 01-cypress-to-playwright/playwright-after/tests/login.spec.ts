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

    await expect.soft(page).toHaveURL(ROUTES.account);
    await expect.soft(navBar.userMenu).toBeVisible();
    await expect(accountPage.title).toHaveText(TEXTS.account.title);
  });

  test('shows an error for invalid credentials', async ({ page, loginPage }) => {
    await loginPage.signIn(unknownUser);

    await expect(loginPage.error).toContainText(TEXTS.login.invalidCredentials);
    await expect.soft(page).toHaveURL(ROUTES.login);
  });

  test('validates required fields', async ({ loginPage }) => {
    await loginPage.submit();

    await expect.soft(loginPage.passwordError).toHaveText(TEXTS.login.passwordRequired);
    await expect(loginPage.emailError).toHaveText(TEXTS.login.emailRequired);
  });

  test('logs out', async ({ page, loginPage, accountPage, navBar }) => {
    // Logs in through the UI on purpose: logging out revokes the token on the server,
    // so it must not be the shared one saved by auth.setup.ts.
    await loginPage.signIn(customer);
    await page.waitForURL(ROUTES.account);

    await navBar.signOut();
    await expect.soft(page).toHaveURL(ROUTES.login);

    await accountPage.goto();
    await expect(page).toHaveURL(ROUTES.login);
  });
});
