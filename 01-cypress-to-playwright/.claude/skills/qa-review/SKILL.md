---
name: qa-review
description: Review changed Cypress or Playwright code with the QA reviewer agents before calling the work done. Use after writing or migrating tests, or when asked to review test code.
---

# QA review gate

1. **Find what changed.** Use the files you were given, or `git status --short` plus `git diff --name-only HEAD`.
   Both reviewers check the tool's best practices plus general test-automation rules (with sources),
   including **only one hard assertion per test, always last**, and **scenario in hooks; action and verification in the test**.
2. **Pick the reviewer:**
   - files under `cypress-before/` → `cypress-reviewer`
   - files under `playwright-after/` → `playwright-reviewer`
   - both → run both, in parallel
   Pass the list of files and nothing about what you expect. The reviewer must reach its own opinion.
3. **Run the linters** in each changed folder: `npm run lint`, plus `npm run typecheck` in `playwright-after/`.
4. **Fix every blocker and major.** Check each finding against the code first; if one is wrong, say why instead of
   changing the code. If a fix needs a foundation file, propose it and stop.
5. **Review again**, at most three rounds.

**Done means:** no blockers, no majors, linters clean, tests green. Report the verdict, what was fixed,
what is left as minor, and any finding you rejected with the reason.
