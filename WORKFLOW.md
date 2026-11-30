# Development workflow

Feature work in this folder goes through three commands, in order: **/spec**, then **/build**, then **/deploy**. Each command hands work to specialist subagents, and the agents pass work to each other through plain files at the project root.

## The six agents

| Agent | Model | What it does | Writes |
|---|---|---|---|
| product-manager | Opus 5.5, high effort | Asks gap questions, then writes the spec | spec.md |
| designer | Sonnet | Designs the user flow and every screen state | design.md |
| architect | Opus 5.5, high effort | Designs data, APIs, auth, hosting | architecture.md |
| developer | Opus 5.5, medium effort | Plans, then builds and fixes | assumptions.md, code, tests |
| qa-tester | Sonnet | Checks every acceptance criterion with evidence | qa-report.md |
| code-reviewer | Opus 5.5, medium effort | Independent review of the diff | review.md |

Agent files live in `.claude/agents/`, commands in `.claude/commands/`.

### When the designer and architect run

`/build` decides this from spec.md and tells you in one line:
- **Designer** runs if the spec has any screen or flow a user sees or interacts with.
- **Architect** runs if the spec involves a new project, stored data, schema changes, a new API, authentication, an external service or a hosting target.
- If neither applies, the build goes straight to the developer's plan.

## The five shared rules

Every agent, and the main session, follows these:

1. Assumptions first. Before doing any work, list every assumption you are making. If an assumption is not backed by spec.md or the instructions you were given, do not proceed on it.
2. Stop and ask. If anything is unclear, ambiguous or contradictory, stop and return your question to the main session instead of guessing. Never fill a gap with a guess.
3. Do the minimum. Do exactly what was asked and nothing else. No extra features, no refactoring, no renaming, no cleanup, no "improvements" that were not requested.
4. Touch only the lines needed. Add, change or remove only the lines the task requires. Leave all other code, comments and formatting as they are. If you notice an unrelated problem, report it, do not fix it.
5. Reproduce before fixing. When you see a bug, do not fix it immediately. First reproduce it and record the exact steps or a failing test that shows it. Only then is it fixed, and the same reproduction is re-run to confirm the fix.

## The three commands

### /spec `<your request>`
1. The product manager reads your request and returns specific questions for every gap (who the user is, the problem, today's situation, step-by-step behaviour, inputs and outputs, edge and error cases, out of scope, constraints, dependencies, success measures).
2. You answer. It asks again until it has no gaps. Answer "not sure" or "you decide" and the item is recorded under "Open questions", never decided silently.
3. It writes spec.md. You see the assumptions, acceptance criteria (AC-1, AC-2, ...) and open questions, and approve or ask for changes. Nothing is built until you approve.

### /build
1. Designer and/or architect run if needed. You review design.md and architecture.md together in one pause, with IRREVERSIBLE decisions and questions listed first.
2. The developer writes assumptions.md (its plan). You approve it.
3. The developer builds.
4. QA checks every criterion. Failures go back to the developer, up to 3 rounds.
5. When QA fully passes, the code reviewer runs. CHANGES REQUIRED goes back to the developer, then QA and review again, up to 2 rounds.
6. If a round limit is hit, it stops and tells you exactly what still fails.
7. You get a summary: what was built, QA per criterion, review verdict, non-blocking issues, unverifiable criteria, unrelated problems spotted.

### /deploy
Only runs when every QA criterion is PASS and the review is APPROVED. It reads the hosting target from architecture.md (or asks), lists what goes where and which environment variables you must set (names only, you set the values), deploys to preview or staging first and gives you the link. Production deploys, production migrations and app store releases need your explicit yes for that specific action. App store submissions are prepared as a checklist for you to do in the store console.

## Models and fallbacks

No agent uses Fable. The product manager and architect, which were originally specified on Fable with a fallback to Opus, run on Opus 5.5 at high effort from the start, so no fallback is needed. If any agent call fails, the main session stops and reports the exact error instead of switching models, and never drops below Opus for any agent set to Opus.

## Handoff files

| File | Written by | Read by |
|---|---|---|
| spec.md | product-manager | everyone |
| design.md | designer | architect, developer, qa-tester, code-reviewer |
| architecture.md | architect | developer, qa-tester, code-reviewer, /deploy |
| assumptions.md | developer (PLAN mode) | you, developer (BUILD mode) |
| qa-report.md | qa-tester | developer, /deploy |
| review.md | code-reviewer | developer, /deploy |

Each agent writes only its own file (the developer also writes code and tests). The code reviewer never sees the developer's reasoning, only the spec files and the diff.

## Worked example

You type:

```
/spec Store managers need to upload a weekly stock count as a CSV and see which SKUs are below reorder level
```

1. **/spec** — The product manager asks, for example: "Which columns does the CSV contain?", "Where is each SKU's reorder level stored today?", "What should happen if a SKU in the file is not in the catalogue?", "Can a manager see other stores' counts?". You answer; one you mark "you decide" becomes an open question. After a second CHECK it returns NO GAPS and writes spec.md with criteria like "AC-3: Uploading a file with a missing `sku` column shows the message 'Column sku is missing' and saves nothing." You approve.
2. **/build** — "Designer and architect will run: there is an upload screen, and counts are stored per store." The designer writes the upload screen with its empty, loading, error and success states, reusing your existing form and table components. The architect adds a `stock_counts` table and an upload endpoint, and marks the new table IRREVERSIBLE. You approve both in one go. The developer's assumptions.md lists the files it will change; you approve. It builds. QA finds AC-3 failing (wrong message) with reproduction steps; the developer reproduces, fixes and re-runs; QA passes. The reviewer flags a missing store-ownership check as BLOCKING; it is fixed, QA and review re-run, verdict APPROVED.
3. **/deploy** — It lists the deployment target and the environment variable names you must set, deploys to staging and gives you the link. You check it, then confirm production explicitly.

## First command to type

```
/spec <describe the feature: who it is for, what problem it solves, and what should happen>
```
