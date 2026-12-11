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
| a soft assertion: `.should(soft('be.visible'))` (our helper) | `await expect.soft(locator).toBeVisible()` (built in) |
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
beforeEach(() => {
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

```ts
// Playwright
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

### A spied request

```js
// Cypress
// in beforeEach
cy.intercept('POST', API.cartItems).as('addToCart');
// in the test
productPage.addToCart();

cy.wait('@addToCart') // inside withSoftAssertions((soft) => { ... })
  .should(soft(({ request }) => expect(request.body.quantity).to.eq(products.cart.quantity)))
  .should(soft(({ response }) => expect(response.statusCode).to.eq(200)));
// ...and the hard assertion on the cart, last
```

```ts
// Playwright: start waiting BEFORE the click
const addResponse = page.waitForResponse(
  (res) => res.url().startsWith(cartsUrl) && res.request().method() === 'POST'
);
await productPage.addToCart();
const response = await addResponse;

expect.soft(response.status()).toBe(200);
expect.soft(response.request().postDataJSON()).toMatchObject({ quantity: cartItem.quantity });
// ...and the hard assertion on the cart, last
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
// Playwright, in data/session.ts: the JWT goes into the state as localStorage.
// auth.setup.ts saves it to a file; the logout test makes its own.
export const signedInState = (token: string) => ({
  cookies: [],
  origins: [{ origin: BASE_URL, localStorage: [{ name: 'auth-token', value: token }] }],
});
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

## 8. General test-automation practices

Some rules belong to neither tool. The reviewer agents check them too, each with its source.

| Rule | Source |
|---|---|
| **Only one hard assertion per test** | team rule, from [xUnit Test Patterns: Verify One Condition per Test](http://xunitpatterns.com/Principles%20of%20Test%20Automation.html) |
| One behaviour per test | [Google Testing Blog](https://testing.googleblog.com/2014/04/testing-on-toilet-test-behaviors-not.html) |
| **Hard assertion last** | team rule |
| **Scenario in hooks, action and verification in the test** (Arrange, Act, Assert) | team rule, from [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) |
| Isolated and deterministic, no sleeps | [Fowler on non-determinism](https://martinfowler.com/articles/nonDeterminism.html), [Google on flaky tests](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) |
| No logic in tests | [Google Testing Blog](https://testing.googleblog.com/2014/07/testing-on-toilet-dont-put-logic-in.html) |
| No assertions in page objects | [Selenium](https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/), [Fowler](https://martinfowler.com/bliki/PageObject.html) |
| DAMP over DRY, descriptive names | [Google Testing Blog](https://testing.googleblog.com/2019/12/testing-on-toilet-tests-too-dry-make.html), [Software Engineering at Google](https://abseil.io/resources/swe-book/html/ch12.html) |
| Set state up through the API | [Cypress](https://docs.cypress.io/app/core-concepts/best-practices) |
| Test what a user sees | [Playwright](https://playwright.dev/docs/best-practices) |

### Test structure: scenario, action, verification

| Part | Also called | Where it goes |
|---|---|---|
| Scenario | Arrange, Given | `beforeEach` (or a fixture): log in, open the starting page, stubs, data |
| Action | Act, When | the test body |
| Verification | Assert, Then | the test body: soft checks first, **the hard assertion last** |

```ts
test.describe('on the products page', () => {
  test.beforeEach(async ({ productsPage }) => {
    await productsPage.goto(); // scenario
  });

  test('searches for a product by name', async ({ productsPage }) => {
    await productsPage.search(search.term); // action

    await expect(productsPage.productNames).toHaveText([search.result]); // verification
  });
});
```

- **The last line is the test's name.** To know what a test proves, read its name and its last line.
- **One `describe` per scenario.** Tests that start from different places go in different blocks, so a hook never
  prepares something its tests do not need.
- **`beforeEach`, hardly ever `beforeAll`.** `beforeAll` shares state between tests, and in Playwright it runs once per
  worker and has no `page`.
- **Fixtures arrange too.** In Playwright, whatever several files need (page objects, the API client, cart cleanup) is a
  [fixture](https://playwright.dev/docs/test-fixtures); `beforeEach` is for the scenario of one block.
- **When opening the page is the behaviour** ("shows the empty state"), it is the action and stays in the test.

**The trade-off.** A test's scenario is now some lines above it, which costs a little DAMP: you read two places. Blocks named
after the scenario ("on a product page") keep that cheap.

### One hard assertion per test

The hard assertion is the outcome in the test's name. Every other check is soft: it fails the test too, but lets it
go on, so one run shows everything that is wrong.

- **Playwright** has this built in: [`expect.soft`](https://playwright.dev/docs/test-assertions#soft-assertions).
- **Cypress** does not. The plugin for it (`cypress-soft-assertions`) was last published in 2022 and asks for Cypress 11, so
  the suite has a small helper, [`withSoftAssertions`](cypress-before/cypress/support/softAssertions.js). A soft check still
  retries, and all failures are reported together at the end of the block.
- **Waits are not assertions.** `cy.wait('@alias')`, `waitForResponse` and `waitForURL` only synchronise. A check on a
  value, such as the URL after login, is an assertion, so it is soft or it is the one hard one.

**The trade-off.** The Cypress docs call [tiny tests with a single assertion](https://docs.cypress.io/app/core-concepts/best-practices)
an anti-pattern in end-to-end tests, because each extra test repeats the setup. The two fit together: keep one behaviour
and all its checks in one test, with one hard assertion and the rest soft. Nothing was split here: there are still 14 tests.
A failing soft check costs time, since each one waits for its own timeout.

---

## 9. Review gates: reviewer agents

A green run says the tests pass. It does not say they are good. Two read-only agents check that part:

| Agent | Reviews | Checklist based on |
|---|---|---|
| [`cypress-reviewer`](.claude/agents/cypress-reviewer.md) | `cypress-before/` | Cypress "Best Practices" + this project's rules |
| [`playwright-reviewer`](.claude/agents/playwright-reviewer.md) | `playwright-after/` | Playwright "Best Practices", "Locators", "Assertions", "Page object models" + this project's rules |

They can only read files, and they get no hint about what to expect. Each finding needs a file, a line, a rule and a
severity. The [`qa-review`](.claude/skills/qa-review/SKILL.md) skill picks the right one, and work is done only when it
reports **no blockers and no majors**. They check the tool's best practices and the [general rules above](#8-general-test-automation-practices). What linters can prove (a missing `await`, a hard wait) is left to `npm run lint`.

What they found in this project:

| Round | Cypress | Playwright |
|---|---|---|
| 1. First version, no page objects | 2 blockers, 3 majors, 2 minors | 3 majors |
| 2. After the page object rework | approved, 2 minors | approved, 1 minor |
| 3. Same code, with the general rules added | 2 majors, 1 minor | 3 majors, 1 minor |
| 4. After fixing round 3 | 1 major, 1 minor | approved, 1 minor |
| 5. After fixing round 4 | approved, 1 minor | (not needed) |
| 6. Same code, with the structure rules added | 2 majors | 2 majors |
| 7. After fixing round 6 | 1 blocker | 1 blocker, 1 major |
| 8. After fixing round 7 | approved, 1 minor | approved, 2 minors |

- **Round 1, Cypress.** Blockers: a fixed `cy.wait(2000)` and a token shared between tests through a `let`.
  Majors: selectors in specs, CSS class selectors, literal routes, texts and data. Minors: `this.users` aliases, data left behind.
- **Round 1, Playwright.** Majors: locators in specs, no page object fixtures, literal routes, texts and data.
- **Round 2.** Minors: cart cleanup skipped when the Cypress test fails, an assertion inside a page object,
  and a test called "wrong password" that really used an unknown user. The name was fixed; the other two are now explained in comments.
- **Round 3.** The same code stopped passing when the bar moved: nearly every test had two to four hard assertions, and one
  test ran assertions in a loop.
- **Round 4.** The best find: our own Cypress helper was wrong. Cypress does not retry a `.should()` that follows `cy.wait()`
  or `cy.request()`, so those "soft" checks were stopping the test. No test failed because of it; only reading the code showed it.
- **Round 5.** The open minor suggests more descriptive test names. They stay the same so the two suites are easy to compare.
- **Round 6.** Again the same code, with a higher bar: scenarios were built inside the tests, and some soft checks came after
  the hard one. (The Cypress reviewer also listed a blocker, a missing `.gitignore` entry. We rejected it: the entry is in the
  `.gitignore` at the root of the repository, which the reviewer could not see.)
- **Round 7.** While restructuring, we added a check that could pass before the app reacted. Both reviewers caught it, and we
  removed it. The logout test now gets its session through the API instead of the login form.
- **Round 8.** Two of the three minors were fixed. The other one is about a test name again.

Every round was run by subagents that were told to follow these agent files. A reviewer agent is a second
opinion, not a substitute for the person who approves the change.

---

## 10. Definition of done for each spec

- [ ] Same test names as the Cypress spec
- [ ] No `waitForTimeout`, no CSS selectors for `data-test`
- [ ] No locators, URLs, expected texts or test data in the spec
- [ ] `npm run typecheck` and `npm run lint` pass
- [ ] `npx playwright test <spec> --repeat-each=3` passes with parallel workers
- [ ] Only one hard assertion per test, always last
- [ ] Scenario in `beforeEach` or a fixture; only action and verification in the test
- [ ] The reviewer agent reports no blockers and no majors
- [ ] Each intentional behaviour change is written in the PR
- [ ] A human read the diff against the original intent, not just the green run
