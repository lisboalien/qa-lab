# Same test, two tools

Every test in [`cypress-before/`](cypress-before) has a twin with the same name in [`playwright-after/`](playwright-after).
This page puts them side by side. The reasons behind each choice are in the [migration guide](MIGRATION_GUIDE.md).

- [Project structure](#project-structure)
- [The 14 tests](#the-14-tests)
- [Code, side by side](#code-side-by-side)

## Project structure

```
cypress-before/                     playwright-after/
├── cypress.config.js               ├── playwright.config.ts
└── cypress/                        ├── tests/
    ├── e2e/                        │   ├── auth.setup.ts
    │   ├── login.cy.js             │   ├── login.spec.ts
    │   ├── shop.cy.js              │   ├── shop.spec.ts
    │   └── shop-api.cy.js          │   └── shop-api.spec.ts
    ├── pages/                      ├── pages/
    │   ├── components/             │   ├── components/
    │   │   └── NavBar.js           │   │   └── NavBar.ts
    │   ├── LoginPage.js            │   ├── LoginPage.ts
    │   └── ...                     │   └── ...
    ├── fixtures/                   ├── data/
    │   └── *.json                  │   └── *.ts
    └── support/                    └── fixtures/
        ├── commands.js                 └── test.ts
        ├── routes.js
        ├── softAssertions.js
        └── users.js
```

| Job | Cypress | Playwright |
|---|---|---|
| Tests | `cypress/e2e/*.cy.js` | `tests/*.spec.ts` |
| Page objects | `cypress/pages/`, imported by the spec | `pages/`, injected by a fixture |
| Test data and texts | `cypress/fixtures/*.json` | `data/*.ts`, typed |
| Routes | `support/routes.js` | `data/routes.ts` |
| Users | `support/users.js` and `cy.customer()` | `data/users.ts` |
| Shared setup | `support/commands.js` | `fixtures/test.ts` |
| Login | `cy.login()`, with `cy.session` | `tests/auth.setup.ts`, with `storageState` |
| Soft assertions | `support/softAssertions.js` (our helper) | `expect.soft` (built in) |
| Credentials | `cypress.env.json` (git-ignored) | `.env` (git-ignored) |

**Watch out for one word:** a *fixture* in Cypress is a data file. In Playwright it is setup code that a test asks for by name.

## The 14 tests

| Test | Cypress | Playwright |
|---|---|---|
| signs in with valid credentials | [`login.cy.js`](cypress-before/cypress/e2e/login.cy.js) | [`login.spec.ts`](playwright-after/tests/login.spec.ts) |
| shows an error for invalid credentials | [`login.cy.js`](cypress-before/cypress/e2e/login.cy.js) | [`login.spec.ts`](playwright-after/tests/login.spec.ts) |
| validates required fields | [`login.cy.js`](cypress-before/cypress/e2e/login.cy.js) | [`login.spec.ts`](playwright-after/tests/login.spec.ts) |
| logs out | [`login.cy.js`](cypress-before/cypress/e2e/login.cy.js) | [`login.spec.ts`](playwright-after/tests/login.spec.ts) |
| sends a contact message | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| validates the contact form | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| shows an error when the server fails | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| searches for a product by name | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| adds a product to the cart | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| shows the empty state | [`shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js) | [`shop.spec.ts`](playwright-after/tests/shop.spec.ts) |
| rejects requests without a token | [`shop-api.cy.js`](cypress-before/cypress/e2e/shop-api.cy.js) | [`shop-api.spec.ts`](playwright-after/tests/shop-api.spec.ts) |
| searches products | [`shop-api.cy.js`](cypress-before/cypress/e2e/shop-api.cy.js) | [`shop-api.spec.ts`](playwright-after/tests/shop-api.spec.ts) |
| returns validation errors | [`shop-api.cy.js`](cypress-before/cypress/e2e/shop-api.cy.js) | [`shop-api.spec.ts`](playwright-after/tests/shop-api.spec.ts) |
| returns the logged-in customer | [`shop-api.cy.js`](cypress-before/cypress/e2e/shop-api.cy.js) | [`shop-api.spec.ts`](playwright-after/tests/shop-api.spec.ts) |

## Code, side by side

Copied from the files. The tests share one shape: scenario in a hook or fixture, then the action, then the checks, with the
one hard assertion last.

### A test

The same three parts. Soft assertions are built into Playwright; the Cypress suite has a helper for them.

**Cypress** · [`cypress-before/cypress/e2e/login.cy.js`](cypress-before/cypress/e2e/login.cy.js)

```js
beforeEach(() => {
  cy.intercept('POST', API.login).as('login');
  loginPage.visit();
});

it('signs in with valid credentials', () => {
  cy.customer().then((customer) => loginPage.signIn(customer));

  withSoftAssertions((soft) => {
    cy.location('pathname').should(soft('eq', ROUTES.account));
    navBar.userMenu.should(soft('be.visible'));
    accountPage.title.should('have.text', texts.account.title);
  });
});
```

**Playwright** · [`playwright-after/tests/login.spec.ts`](playwright-after/tests/login.spec.ts)

```ts
test.beforeEach(async ({ loginPage }) => {
  await loginPage.goto();
});

test('signs in with valid credentials', async ({ page, loginPage, accountPage, navBar }) => {
  await loginPage.signIn(customer);

  await expect.soft(page).toHaveURL(ROUTES.account);
  await expect.soft(navBar.userMenu).toBeVisible();
  await expect(accountPage.title).toHaveText(TEXTS.account.title);
});
```

### A page object

A getter that queries every time becomes a `Locator` created once. Test ids become labels and roles where the page allows it.

**Cypress** · [`cypress-before/cypress/pages/LoginPage.js`](cypress-before/cypress/pages/LoginPage.js)

```js
// excerpt
get emailInput() {
  return cy.getByDataTest('email');
}

signIn({ email, password }) {
  this.emailInput.type(email);
  this.passwordInput.type(password, { log: false });
  this.submit();
}
```

**Playwright** · [`playwright-after/pages/LoginPage.ts`](playwright-after/pages/LoginPage.ts)

```ts
// excerpt
constructor(private readonly page: Page) {
  this.emailInput = page.getByLabel('Email address');
  this.passwordInput = page.getByRole('textbox', { name: 'Password' });
  this.submitButton = page.getByRole('button', { name: 'Login', exact: true });
  // The error messages have no role or label.
  this.error = page.getByTestId('login-error');
  this.emailError = page.getByTestId('email-error');
  this.passwordError = page.getByTestId('password-error');
}

async signIn({ email, password }: Credentials) {
  await this.emailInput.fill(email);
  await this.passwordInput.fill(password);
  await this.submit();
}
```

### A fake server error

`cy.intercept` takes the HTTP method. `page.route` matches every method, so the handler checks it.

**Cypress** · [`cypress-before/cypress/e2e/shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js)

```js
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
```

**Playwright** · [`playwright-after/tests/shop.spec.ts`](playwright-after/tests/shop.spec.ts)

```ts
test.beforeEach(async ({ page, contactPage }) => {
  await page.route(messagesUrl, (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 500, json: serverError }) : route.fallback()
  );
  await contactPage.goto();
});

test('shows an error when the server fails', async ({ contactPage }) => {
  await contactPage.fillForm(validMessage);
  await contactPage.send();

  await expect(contactPage.banner(serverError.message)).toBeVisible();
});
```

### A request the test waits for

Cypress can wait after the click, because the hook already registered `@addToCart`. Playwright starts waiting before it.

**Cypress** · [`cypress-before/cypress/e2e/shop.cy.js`](cypress-before/cypress/e2e/shop.cy.js)

```js
beforeEach(() => {
  cy.intercept('POST', API.cartItems).as('addToCart');
  productsPage.visit();
  productsPage.openProduct(products.cart.name);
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
```

**Playwright** · [`playwright-after/tests/shop.spec.ts`](playwright-after/tests/shop.spec.ts)

```ts
test.beforeEach(async ({ productsPage, deleteCartsAfterTest }) => {
  deleteCartsAfterTest();
  await productsPage.goto();
  await productsPage.openProduct(cartItem.name);
});

test('adds a product to the cart', async ({ page, productPage, navBar }) => {
  await productPage.setQuantity(cartItem.quantity);
  const addResponse = page.waitForResponse(
    (res) => res.url().startsWith(cartsUrl) && res.request().method() === 'POST'
  );
  await productPage.addToCart();
  const response = await addResponse;

  expect.soft(response.status()).toBe(200);
  expect.soft(response.request().postDataJSON()).toMatchObject({ quantity: cartItem.quantity });
  await expect.soft(productPage.toast).toContainText(TEXTS.products.addedToCart);
  await expect(navBar.cartQuantity).toHaveText(String(cartItem.quantity));
});
```

### An API test

Cypress fails on a 4xx unless told not to. Playwright never does, so every status is checked.

**Cypress** · [`cypress-before/cypress/e2e/shop-api.cy.js`](cypress-before/cypress/e2e/shop-api.cy.js)

```js
it('rejects requests without a token', () => {
  withSoftAssertions((soft) => {
    cy.request({ url: API.me, failOnStatusCode: false })
      .should(soft(({ body }) => expect(body.message).to.eq(texts.api.unauthorized)))
      .its('status')
      .should('eq', 401);
  });
});
```

**Playwright** · [`playwright-after/tests/shop-api.spec.ts`](playwright-after/tests/shop-api.spec.ts)

```ts
test('rejects requests without a token', async ({ anonymousApi }) => {
  const res = await anonymousApi.get(API.me);

  expect.soft(await res.text()).toContain(TEXTS.api.unauthorized);
  expect(res.status()).toBe(401);
});
```

### Logging in once

`cy.session` caches the login and checks that it still works. Playwright saves it to a file that every worker reads.

**Cypress** · [`cypress-before/cypress/support/commands.js`](cypress-before/cypress/support/commands.js)

```js
Cypress.Commands.add('login', () => {
  cy.session(
    'customer',
    () => {
      cy.apiToken().then((token) => {
        cy.visit(ROUTES.home);
        cy.window().then((win) => win.localStorage.setItem(TOKEN_KEY, token));
      });
    },
    {
      validate() {
        cy.visit(ROUTES.home);
        cy.window().then((win) => {
          const token = win.localStorage.getItem(TOKEN_KEY);
          cy.request({ url: API.me, headers: { Authorization: `Bearer ${token}` } });
        });
      },
    }
  );
});
```

**Playwright** · [`playwright-after/tests/auth.setup.ts`](playwright-after/tests/auth.setup.ts)

```ts
setup('authenticate as customer', async ({ request }) => {
  const res = await request.post(`${API_URL}${API.login}`, { data: customer });
  expect(res.status(), await res.text()).toBe(200);
  const { access_token } = (await res.json()) as { access_token: string };

  await mkdir(dirname(AUTH_FILE), { recursive: true });
  await writeFile(AUTH_FILE, JSON.stringify(signedInState(access_token)));
});
```
