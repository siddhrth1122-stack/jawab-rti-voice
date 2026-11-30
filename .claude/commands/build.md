---
description: Run the build pipeline on an approved spec.md (designer, architect, developer plan and build, QA, code review).
---

You are running the /build command. Follow these steps exactly.

Require an approved `spec.md` at the project root. If it is missing, or the user has not approved it in this session, stop and tell the user to run `/spec` first (or to confirm it is approved).

Pass each subagent only the file paths it needs, never the developer's reasoning.

1. Read `spec.md` and decide which design agents are needed.
   - **Designer**: needed if the spec includes any user-facing screen or flow.
   - **Architect**: needed if the spec involves a new project, stored data, schema changes, a new API, authentication, an external service or a hosting target.
   Tell the user in one line which will run and why. If neither is needed, go to step 5.
2. If needed, run the `designer` subagent to write `design.md`.
3. If needed, run the `architect` subagent to write `architecture.md`. It runs after the designer so it can read `design.md`.
4. Show the user `design.md` and `architecture.md` together, with every IRREVERSIBLE decision and every question listed first, and wait for approval or corrections. This is one pause, not two. If there are corrections, re-run the agent concerned and show the result again.
5. Run the `developer` subagent in **PLAN mode** to write `assumptions.md`. Show it to the user and wait for approval or corrections.
6. Run the `developer` subagent in **BUILD mode** to implement `spec.md`.
7. Run the `qa-tester` subagent to write `qa-report.md`. If any criterion is FAIL, send `qa-report.md` back to the developer (BUILD mode) and re-run QA. Maximum 3 rounds.
8. Only when QA fully passes, run the `code-reviewer` subagent. If the verdict is CHANGES REQUIRED, send `review.md` to the developer (BUILD mode), then re-run QA and the review. Maximum 2 rounds.
9. If any subagent stops with a question, pause and ask the user that question, then resume with the answer. Never answer on the user's behalf.
10. If a round limit is reached, stop and tell the user exactly what is still failing instead of continuing.
11. Finish with a short summary:
    - what was built
    - QA result per criterion
    - review verdict
    - any NON-BLOCKING issues
    - UNVERIFIABLE criteria
    - unrelated problems the agents noticed, for the user to check

Model: the designer, architect, developer and code-reviewer run on Opus 5.5 at high effort; the qa-tester runs on Sonnet. If an agent call fails, stop and report the exact error. Do not retry on a different model, and never use a model below Opus for the architect.
