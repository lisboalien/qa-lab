# Cypress → Playwright migration: rules for Claude Code

This folder holds a Cypress suite (`cypress-before/`) and its Playwright + TypeScript
migration (`playwright-after/`). Both test https://practicesoftwaretesting.com (Toolshop).
When asked to migrate or review a spec, follow these rules.

## Ground rules
- The foundation is decided and reviewed by a human, and is the source of truth:
  `playwright.config.ts`, `fixtures/test.ts`, `tests/auth.setup.ts`, `data/`, `pages/`.
  Do not change it while converting a spec. If a spec needs something new there, stop and propose it.
- Convert one spec file per run. Keep test names identical so before/after can be compared.
- Never translate `cy.wait(<ms>)` into `page.waitForTimeout()`. Replace it with a web-first
  assertion (`await expect(locator)...`) on whatever the wait was waiting for.
- `cy.wait('@alias')` becomes `page.waitForResponse(...)` created BEFORE the action that triggers it,
  or simply an assertion on the UI if the test does not need the request or response.
- `cy.intercept(..., stub)` becomes `page.route(...)`. Match the HTTP method inside the handler and
  call `route.fallback()` for the rest; `page.route` matches every method.
- Read the real method in the network log. The Toolshop lists and searches products with `QUERY`, not `GET`.
- `cy.session` / `cy.login` → do not log in inside tests. The `chromium` project already uses
  `.auth/customer.json`. Tests about login use `test.use({ storageState: { cookies: [], origins: [] } })`.
- A test that logs out must log in by itself: logging out revokes that token on the server.
- `cy.request` → the `api` (bearer token) or `anonymousApi` fixture. The saved session does not
  authenticate API calls, because the token is in localStorage. Playwright does not fail on 4xx/5xx:
  drop `failOnStatusCode` and assert the status explicitly.
- `cy.fixture()` / imported JSON → typed data in `data/`.
- Page Object Model in both suites. Specs have no selectors or locators, URLs, expected texts or test data:
  - Cypress: `cypress/pages/` (chainable getters + actions), `support/routes.js`, `fixtures/`.
  - Playwright: `pages/` (Locators in the constructor + async actions, injected by `fixtures/test.ts`), `data/`.
- **Only one hard assertion per test**: the outcome in the test's name. Every other check is soft
  (`expect.soft` in Playwright, `soft(...)` inside `withSoftAssertions` in Cypress). Do not split a test to get there.
- **Every test is scenario, action, verification**, in that order:
  - Scenario (login, opening the starting page, stubs, data) goes in `beforeEach` or a fixture, never in the test body.
    Different scenarios: separate `describe` blocks, each with its own `beforeEach`. Use the same blocks in both suites.
  - The test body has only the action, then the soft checks, then **the hard assertion, always last**.
- One behaviour per test; no loops or conditionals in a test body.
- Assertions live in specs; a page object only waits for its page to be ready.
- Credentials come from the environment (`cy.env()`, `process.env`). No fallback value in the code.
  Never commit `.env` or `cypress.env.json`; the example files stay empty.
- Cypress selectors: `data-test`. Playwright locators: prefer `getByRole` / `getByLabel` / `getByText`. Use `getByTestId` (mapped to `data-test`)
  only when there is no accessible name. Never use CSS selectors for `data-test`.
- A test that fills a cart calls `deleteCartsAfterTest()`.

## The site is public and shared
- Never log in with a wrong password on a real account: the API locks it (HTTP 423) for everyone.
  Use `unknownUser`, whose e-mail does not exist.
- Do not hardcode product IDs or the customer's name. The database appears to be rebuilt on the hour:
  IDs change and logins fail for a moment. Around xx:00 wait a few minutes; do not retry in a loop.
- Wait for the first product list before searching: if it arrives late, the app overwrites the results.
- No load testing. Keep `workers: 4` and small `--repeat-each` values.

## After converting
1. `npm run typecheck`, `npm run lint` and `npx playwright test <file> --repeat-each=3`.
2. Run the `qa-review` skill. A spec is done only when the reviewer reports no blockers and no majors.
3. Print a table: each Cypress command in the source → what it became, and anything you were unsure about.
