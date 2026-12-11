---
name: migrate-cypress-spec
description: Convert one Cypress spec file to Playwright + TypeScript following this folder's CLAUDE.md. Use when asked to migrate, convert or port a .cy.js file.
---

# Migrate one Cypress spec

Input: the path of one spec, for example `cypress-before/cypress/e2e/shop.cy.js`.
If no path or more than one path is given, ask which spec to convert first.

## Steps

1. **Read the rules.** Read `CLAUDE.md`, then the foundation in `playwright-after/`:
   `playwright.config.ts`, `fixtures/test.ts`, `tests/auth.setup.ts`, `data/`, and the page objects in `pages/`.
2. **Inventory, before writing code.** Read the spec, plus the page objects, custom commands and fixtures it uses. List:
   - custom commands, `cy.session`, fixtures and `this.*` aliases
   - every `cy.intercept` (stub or spy, with its HTTP method) and every `cy.wait` (alias or milliseconds)
   - every `cy.request`, and whether it needs a token
   - data the spec creates, and any dependency on shared state or test order
3. **Check the foundation.** If the spec needs a fixture, page object or data that does not exist, stop and propose it.
   Never edit the foundation.
4. **Convert.** Write `playwright-after/tests/<name>.spec.ts` (`shop.cy.js` → `shop.spec.ts`).
   Same describe blocks, hooks and test names, same order, same intent. No locators, URLs or texts in the spec: use the page
   objects (from the fixtures) and `data/`. If the file already exists, ask before overwriting it.
5. **Verify.** From `playwright-after/`:
   - `npm run typecheck` and `npm run lint`
   - `npx playwright test tests/<name>.spec.ts --repeat-each=3`
   If a test fails, find the cause. Do not add timeouts, retries or `waitForTimeout`, and do not weaken an assertion.
   Stop after three attempts and report what you saw. The site is public: do not raise `--repeat-each` or the workers.
6. **Review gate.** Run the `qa-review` skill on the new spec. It is not done while the
   `playwright-reviewer` reports a blocker or a major.
7. **Report**, in this order:
   - Result: tests converted, passes and failures, reviewer verdict.
   - Mapping table: Cypress command (with line) | Playwright equivalent | note.
   - **Review by hand**: intent that changed, hard waits removed and what replaced them,
     `waitForResponse` timing, HTTP methods in `page.route`, shared state, data left on the site,
     and anything you were unsure about.

## Done when

- Test names match the Cypress spec
- Only one hard assertion per test, always last; the others are `expect.soft`
- The scenario is in `beforeEach` or a fixture; the test body has only the action and the verification
- No `waitForTimeout` and no CSS selectors for `data-test`
- Type check, lint and `--repeat-each=3` pass
- `playwright-reviewer` reports no blockers and no majors
- The foundation files are unchanged (`git diff --stat`)
