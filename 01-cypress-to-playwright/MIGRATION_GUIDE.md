# Migrating a Cypress suite to Playwright + TypeScript, with Claude Code as a co-pilot

This guide walks through a real (small) migration: the Cypress suite in
[`cypress-before/`](cypress-before) becomes the Playwright suite in
[`playwright-after/`](playwright-after). Both test the same public practice site,
[Toolshop](https://practicesoftwaretesting.com), so you can run them side by side and compare.

The suite is small on purpose, but it uses the things that make real migrations hard:
Page Objects, custom commands, `cy.session`, fixtures, `cy.intercept` stubs and spies, and `cy.request` API tests.
The Cypress side is a good suite on purpose: migrating is not an excuse to hide bad tests.

---

## 1. The plan in one picture

```
Inventory  ->  Foundation (human decides)  ->  Convert spec by spec (AI)  ->  Review gate  ->  Run both in CI  ->  Delete Cypress
```

1. **Inventory** what you have: custom commands, fixtures, intercepts, hard waits, shared state.
2. **Settle the foundation first**: config, auth, page objects, fixtures, test data. This is where the
   architecture decisions live. An AI can type it, but a human decides and reviews it.
3. **Convert one spec at a time** with Claude Code, using rules written down in
   [`CLAUDE.md`](CLAUDE.md) and the [`migrate-cypress-spec`](.claude/skills/migrate-cypress-spec/SKILL.md) skill.
4. **Review gate**: type check, lint, run each spec several times in parallel, pass the
   [reviewer agent](.claude/agents/playwright-reviewer.md), and read the diff.
5. **Run both suites in CI** for a while, then remove Cypress.

---

## 2. Step 1: inventory

Ask Claude Code for the inventory before any code is written. Example prompt:

> Read `cypress-before/`. List every page object, custom command, fixture, `cy.intercept`, `cy.wait`,
> `cy.session` and any test that depends on shared state or test order. Don't write code yet.

For this suite the inventory is:

| What | Where | Why it matters |
|---|---|---|
| Page objects with chainable getters | cypress/pages/ | Become classes with `Locator` fields, injected by fixtures |
| `cy.getByDataTest()` | commands.js | Selector convention: keep it, or move to roles |
| `cy.login()` with `cy.session` + `validate()` | commands.js | Becomes a setup project + `storageState`; the token is in localStorage |
| `cy.customer()`, `cy.apiToken()` | commands.js | Become typed data and the `api` fixture |
| Routes, texts and data | support/routes.js, fixtures/ | Become typed modules in `data/` |
| `cy.intercept` stubs (empty list, 500) and spies (`@sendMessage`, `@addToCart`) | shop.cy.js | Two different Playwright APIs |
| A stub on the HTTP `QUERY` method | shop.cy.js | Easy to "correct" to `GET` by mistake |
| `failOnStatusCode: false` | shop-api.cy.js | Opposite default in Playwright |
| Logout with the cached session | login.cy.js | Revokes a token that other tests would share |

---

## 3. Step 2: the foundation (a human decides and reviews)

| File | Replaces | Decision |
|---|---|---|
| [`playwright.config.ts`](playwright-after/playwright.config.ts) | `cypress.config.js` | `testIdAttribute: 'data-test'` to match the app; `fullyParallel: true` with 4 workers |
| [`tests/auth.setup.ts`](playwright-after/tests/auth.setup.ts) | `cy.login()` / `cy.session` | Log in once through the API, write the token as localStorage into `.auth/customer.json`, reuse it in every worker |
| [`pages/`](playwright-after/pages) | `cypress/pages/` | Locators built once in the constructor; actions are async; assertions stay in the specs |
| [`fixtures/test.ts`](playwright-after/fixtures/test.ts) | imports of page objects, `cy.apiToken()` | Page objects injected by name; `api` and `anonymousApi` clients; `deleteCartsAfterTest` cleans up |
| [`data/`](playwright-after/data) | `support/routes.js`, `fixtures/*.json` | Typed routes, texts, data and credentials |

Why first: each line above is a design decision (how auth works, how data is isolated, how tests clean up).
Leave them open spec by spec and you get five different answers. Once they exist, the AI has something concrete to follow.

### How the Page Objects map

| | Cypress | Playwright |
|---|---|---|
| An element | a getter that runs `cy.get` each time | a `readonly Locator` created in the constructor (lazy, so it is safe) |
| An action | a plain method; commands queue up | an `async` method; every call is awaited |
| Getting the object | `import loginPage from '../pages/LoginPage'` | a fixture: `async ({ loginPage }) => ...` |
| Sharing | one instance per file is fine: `cy` is global | one instance per test: it holds that test's `page` |

The Cypress docs list *sharing page objects* as an anti-pattern and lean towards custom commands and programmatic
setup. Here the page objects only hold selectors and user actions; login and data setup stay in the API.

---

## 4. Concept map

| Cypress | Playwright |
|---|---|
| `cy.visit('/x')` | `await page.goto('/x')` |
| `cy.get('[data-test=x]')` / custom `getByDataTest` | `page.getByTestId('x')` with `testIdAttribute: 'data-test'`, better: `getByRole` / `getByLabel` |
| `cy.contains(sel, 'text')` | `page.locator(sel).filter({ hasText: 'text' })` / `getByText` |
| `.type('x')` | `.fill('x')` (use `pressSequentially` only if the app needs key events) |
| `.select('Warranty')` | `.selectOption('Warranty')` |
| `.should('be.visible')` | `await expect(locator).toBeVisible()` |
| `.should('not.be.visible')` | `await expect(locator).toBeHidden()` |
| `.should('have.text', t)` / `'contain'` | `toHaveText(t)` / `toContainText(t)` |
| `.should('have.length', n)` | `toHaveCount(n)` |
| `cy.url().should('include', '/x')` | `await expect(page).toHaveURL(/\/x/)` |
| `import texts from '../fixtures/texts.json'` | `import { TEXTS } from '../data/texts'` (typed) |
| page object getter: `get error() { return cy.getByDataTest('login-error') }` | `readonly error: Locator`, set in the constructor |
| `cy.env(['TOOLSHOP_PASSWORD'])` | `process.env.TOOLSHOP_PASSWORD` |
| `cy.session()` | setup project + `storageState` |
| `cy.request()` | `APIRequestContext` (here the `api` and `anonymousApi` fixtures) |
| `failOnStatusCode: false` | nothing: Playwright never throws on status codes |
| `cy.intercept(url, stub)` | `page.route(url, route => route.fulfill(...))` |
| `cy.intercept(url).as('x')` + `cy.wait('@x')` | `const p = page.waitForResponse(...)` before the action, then `await p` |
| `cy.wait(<ms>)`, if you find one | delete it; assert on what you were waiting for |
| `Cypress.Commands.add` | fixtures (`test.extend`) or plain helper functions |
| `Cypress.expose('apiUrl')` | a typed constant: `import { API_URL } from '../data/routes'` |

---

## 5. Before and after

### A page object

```js
// Cypress: cypress/pages/LoginPage.js (excerpt)
class LoginPage {
  get emailInput() {
    return cy.getByDataTest('email');
  }

  signIn({ email, password }) {
    this.emailInput.type(email);
    this.passwordInput.type(password, { log: false });
    this.submit();
  }
}

export default new LoginPage();
```

```ts
// Playwright: pages/LoginPage.ts (excerpt)
export class LoginPage {
  readonly emailInput: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email address');
  }

  async signIn({ email, password }: Credentials) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submit();
  }
}
```

### The spec that uses it

```js
// Cypress
it('signs in with valid credentials', () => {
  loginPage.visit();
  cy.customer().then((customer) => loginPage.signIn(customer));

  cy.location('pathname').should('eq', ROUTES.account);
  accountPage.title.should('have.text', texts.account.title);
  navBar.userMenu.should('be.visible');
});
```

```ts
// Playwright (beforeEach opens the login page)
test('signs in with valid credentials', async ({ page, loginPage, accountPage, navBar }) => {
  await loginPage.signIn(customer);

  await expect(page).toHaveURL(ROUTES.account);
  await expect(accountPage.title).toHaveText(TEXTS.account.title);
  await expect(navBar.userMenu).toBeVisible();
});
```

### A spied request

```js
// Cypress
cy.intercept('POST', API.cartItems).as('addToCart');
// ...open the product...
productPage.addToCart();

cy.wait('@addToCart').then(({ request, response }) => {
  expect(request.body.quantity).to.eq(products.cart.quantity);
  expect(response.statusCode).to.eq(200);
});
```

```ts
// Playwright: start waiting BEFORE the click
const addResponse = page.waitForResponse(
  (res) => res.url().startsWith(cartsUrl) && res.request().method() === 'POST'
);
await productPage.addToCart();
const response = await addResponse;

expect(response.status()).toBe(200);
expect(response.request().postDataJSON()).toMatchObject({ quantity: cartItem.quantity });
```

### `cy.session` becomes a saved state

```js
// Cypress, in commands.js
cy.apiToken().then((token) => {
  cy.visit(ROUTES.home);
  cy.window().then((win) => win.localStorage.setItem(TOKEN_KEY, token));
});
```

```ts
// Playwright, in auth.setup.ts: the JWT goes into the state file as localStorage
const state = {
  cookies: [],
  origins: [{ origin: baseURL, localStorage: [{ name: 'auth-token', value: access_token }] }],
};
```

---

## 6. Pitfalls

### Found on this migration

1. **A slow first list overwrites the search results.** Search while the home page is still loading,
   and when the first product list arrives it replaces the results. Reproduced by delaying that request:
   the page said "45 products found for 'thor hammer'". This is an app bug. Both `ProductsPage`
   objects wait for the first list before they search. An early version of the Cypress test used `cy.wait(2000)`,
   which hid the problem.
2. **Stale data can satisfy a weak assertion.** Right after clicking Search, the old 9 products are still
   on screen, and one of them is Thor Hammer. "Thor Hammer is visible" passes before the search ran.
   `toHaveText([search.result])` checks the whole list.
3. **The saved session has to match where the app keeps its token.** The usual recipe, log in with
   `request` and call `request.storageState()`, saves cookies. The Toolshop uses localStorage, so the
   setup writes the state file itself.
4. **Logged in in the browser is not logged in for the API.** With the token in localStorage, the
   `request` fixture gets a 401 even though the page is signed in. The `api` fixture sends the bearer token.
   The opposite trap, a new request context that inherits a session cookie, does **not** apply here:
   `request.newContext()` does inherit `storageState`, but localStorage is never sent with a request.
5. **The token lives for 5 minutes.** `cy.session` has `validate()` and logs in again; a saved state has no
   such check. This suite runs in seconds, but a longer one needs a token refresh or a login per worker.
6. **Logging out kills that session.** It revokes the token on the server. With one saved state shared by
   every worker, a logout test that uses it can break the others. It gets its own login.
7. **Not every read is a `GET`.** The Toolshop lists products with the HTTP `QUERY` method. A stub that
   filters by `GET` never runs, and the test sees the real 9 products.
8. **A wrong password on a public site hurts everyone.** The API locks an account after repeated failures
   (HTTP 423), and the demo accounts are shared. The test uses an e-mail that does not exist.
   Other people can lock an account too: it happened while this suite was being written, another
   reason to keep the credentials out of the code.
9. **Role-first locators need accessible markup.** "Sign out" is a link without `href`, so it has no link
   role; the contact error banner has no `alert` role, although the success banner does. The tests fall
   back to a test id and to text. Both are worth reporting as accessibility issues.
10. **The test environment has its own clock.** The site rebuilt its database at 16:00 and 17:00 UTC
    on the day this was written. Around 17:00 the demo login returned 401 and the Cypress API spec failed
    with nothing wrong in the code; minutes later it passed. Product IDs change at each rebuild.
    Before debugging a sudden 401, check the time. Do not retry in a loop: failed logins can lock the account.

Also seen while exploring, not covered by a test: on the contact form, correcting a message after a
validation error and clicking Send can lose the first click. The likely cause is that the error text
disappears on blur and the button moves before the click completes. A person would hit it too.

### General ones to check in any migration

- **Wait for the response before you trigger it.** `cy.wait('@alias')` can be called after the click;
  `page.waitForResponse()` created after the click can miss a fast response.
- **`page.route` matches every HTTP method.** Check `route.request().method()` and call `route.fallback()`.
- **No `failOnStatusCode`.** Playwright never fails on a 4xx/5xx. Assert the status of every call you depend on.
- **`.type()` vs `.fill()`.** `fill` sets the value at once. If the app reacts to each key, use `pressSequentially`.
- **`should` callbacks.** `.should(($el) => { ... })` retries the whole callback. A plain `expect`
  in Playwright does not; use `expect.poll` or `expect(...).toPass()`.

---

## 7. Where Claude Code helps, and where you review by hand

**Good at (save time here):**
- The inventory: reading the whole suite and listing commands, intercepts and smells.
- Mechanical translation of `cy.get(...).should(...)` chains into `await expect(...)`.
- Turning `data-test` selectors into `getByRole`/`getByLabel` when the markup has real labels.
- Writing the command-by-command mapping table for the pull request.

**Review by hand (it gets these wrong or can't know them):**
- Anything about shared state, parallelism and test isolation (pitfalls 5, 6 and 8).
- Hard waits: check that a `cy.wait(<ms>)` did not become `waitForTimeout(<ms>)`.
- Assertions that stale data can satisfy (pitfall 2).
- The timing of `waitForResponse` and the HTTP method in `page.route`.
- Whether the converted test still checks the same *intent*: a green test can assert less than before.

**How the rules are given to the AI:**
- [`CLAUDE.md`](CLAUDE.md) holds the migration rules (no hard waits, locator priority, how auth and data work).
- The [`migrate-cypress-spec`](.claude/skills/migrate-cypress-spec/SKILL.md) skill runs the same
  steps every time: inventory, convert one file, type check, run it 3 times, pass the review gate, report a "review by hand" list.

Run it from this folder with Claude Code:

```
> /migrate-cypress-spec cypress-before/cypress/e2e/shop.cy.js
```

---

## 8. Review gates: reviewer agents

A green run says the tests pass. It does not say they are good. Two read-only agents check that part:

| Agent | Reviews | Checklist based on |
|---|---|---|
| [`cypress-reviewer`](.claude/agents/cypress-reviewer.md) | `cypress-before/` | Cypress "Best Practices" + this project's rules |
| [`playwright-reviewer`](.claude/agents/playwright-reviewer.md) | `playwright-after/` | Playwright "Best Practices", "Locators", "Assertions", "Page object models" + this project's rules |

They can only read files, and they get no hint about what to expect. Each finding needs a file, a line, a rule and a
severity. The [`qa-review`](.claude/skills/qa-review/SKILL.md) skill picks the right one, and work is done only when it
reports **no blockers and no majors**. What linters can prove (a missing `await`, a hard wait) is left to `npm run lint`.

What they found in this project, on the first version (no page objects) and after the rework:

| | First version | After the rework |
|---|---|---|
| Cypress | changes requested: 2 blockers, 3 majors, 2 minors | approved: 0 blockers, 0 majors, 2 minors |
| Playwright | changes requested: 0 blockers, 3 majors | approved: 0 blockers, 0 majors, 1 minor |

- **Cypress, first version.** Blockers: a fixed `cy.wait(2000)` and a token shared between tests through a `let`.
  Majors: selectors in specs, CSS class selectors, literal routes, texts and data. Minors: `this.users` aliases, data left behind.
- **Playwright, first version.** Majors: locators in specs, no page object fixtures, literal routes, texts and data.
- **After the rework.** Minors: cart cleanup skipped when the Cypress test fails, an assertion inside a page object,
  and a test called "wrong password" that really used an unknown user. The name was fixed; the other two are now explained in comments.

Both versions were reviewed by subagents that were told to follow these agent files. A reviewer agent is a second
opinion, not a substitute for the person who approves the change.

---

## 9. Definition of done for each spec

- [ ] Same test names as the Cypress spec
- [ ] No `waitForTimeout`, no CSS selectors for `data-test`
- [ ] No locators, URLs, expected texts or test data in the spec
- [ ] `npm run typecheck` and `npm run lint` pass
- [ ] `npx playwright test <spec> --repeat-each=3` passes with parallel workers
- [ ] The reviewer agent reports no blockers and no majors
- [ ] Each intentional behaviour change is written in the PR
- [ ] A human read the diff against the original intent, not just the green run
