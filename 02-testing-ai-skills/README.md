# 02 · Testing AI skills like a QA

Popular Claude Code skills, tested the way we test any other product: each one only against what it promises.

## How every skill is tested

1. **Read it first**: what it promises, what it tells the agent to do, what it runs, what it sends out. The tested commit is pinned.
2. **Turn the promise into criteria**, written before the first run. What a skill does not promise never counts against it.
3. **Build a scenario for that promise only.**
4. **Run it with and without the skill**: same model, same request, same tools, three times each, always in a new session.
5. **Give a verdict per criterion**, with evidence. Three runs show large differences, not small ones.

## The app

[`app/`](app) is HelpDesk Lite, a small support desk with no dependencies. This is the **original version**, and it
stays as it is: every scenario starts from a copy of it. To see what a scenario changed, compare it with this folder.

## Skills

| # | Skill | Status |
|---|---|---|
| 01 | [user-qa](https://github.com/Codeminer42/skills/tree/main/user-qa) by Codeminer42 | Preparing the scenario |

Each skill gets its own folder here when its runs are done, with the scenario, the results with and without the skill,
and the changed version of the skill if there is one.
