# 01 · Cypress → Playwright + TypeScript, with Claude Code

A hypothetical but realistic migration, shown as before and after. Both suites test
[Practice Software Testing (Toolshop)](https://practicesoftwaretesting.com), a public practice
shop by Testsmith with a [documented REST API](https://api.practicesoftwaretesting.com/api/documentation).

| Folder | What it is |
|---|---|
| [`cypress-before/`](cypress-before) | The original Cypress suite: Page Objects, `cy.session`, fixtures, intercepts, API tests |
| [`playwright-after/`](playwright-after) | The same 14 tests in Playwright + TypeScript: Page Objects, setup project, fixtures, parallel |
| [`PARITY.md`](PARITY.md) | **Same test, two tools**: project structures and code side by side |
| [`MIGRATION_GUIDE.md`](MIGRATION_GUIDE.md) | Step by step: inventory, foundation, concept map, pitfalls, where AI helps |
| [`CLAUDE.md`](CLAUDE.md) + [`.claude/skills/`](.claude/skills) | The rules, the migration skill and the review gate used with Claude Code |
| [`.claude/agents/`](.claude/agents) | Two QA reviewer agents, one for Cypress and one for Playwright |

## Run it

Requires Node 22+ and internet access. There is no app to start: the site is public.

1. **Get a demo account.** The site publishes its test accounts in its
   [documentation](https://github.com/testsmith-io/practice-software-testing#readme). Pick one with the role `user`.
   If it is locked (other people use it too), pick another.
2. **Fill in the credentials.** They are never in the code, and both files are git-ignored:

   ```bash
   cp cypress-before/cypress.env.example.json cypress-before/cypress.env.json
   cp playwright-after/.env.example playwright-after/.env
   ```

   Then set `TOOLSHOP_EMAIL` and `TOOLSHOP_PASSWORD` in each one. In CI, use secrets instead:
   `CYPRESS_TOOLSHOP_EMAIL` and `CYPRESS_TOOLSHOP_PASSWORD` for Cypress, `TOOLSHOP_EMAIL` and
   `TOOLSHOP_PASSWORD` for Playwright. A run stops at once if they are missing.
3. **Run.**

   ```bash
   # Before
   cd cypress-before && npm install && npm test

   # After
   cd playwright-after && npm install && npx playwright install chromium && npm test
   ```

Lint either suite with `npm run lint`.

The site is shared by many people, so keep runs small. Avoid the top of the hour, when
its database appears to be rebuilt and logins can fail. Each full run sends one real contact message.

## Before vs after

| | Cypress | Playwright |
|---|---|---|
| Tests | 14 | 14 (same names) + 1 login setup |
| Language | JavaScript | TypeScript (typed test data) |
| Time for a full run (one laptop) | 45 to 62 s | about 13 s |
| Stability check | 3 runs, 42/42 | `--repeat-each=3`, 42/42 + setup |
| Page Objects | chainable getters, imported by the spec | `Locator` fields, injected by fixtures |
| Selectors | `data-test` | roles and labels first, `data-test` as fallback |
| Login | `cy.session` in a command | one setup project, `storageState` shared by all workers |
| Cart cleanup | in an `afterEach` hook | in a fixture |
| Parallel on one machine | not built in: specs run one by one ([parallel runs](https://docs.cypress.io/cloud/features/smart-orchestration/parallelization) need Cypress Cloud or a plugin) | yes, `fullyParallel` with 4 workers |
| Lint | `eslint-plugin-cypress` | `typescript-eslint` + `eslint-plugin-playwright` |

Times come from a live public site, so they vary. Most of the difference is the 4 workers.
