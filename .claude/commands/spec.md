---
description: Turn a feature request into an approved spec.md via the product-manager subagent (gap questions first, then the spec).
argument-hint: <describe the feature, who it is for and why>
---

You are running the /spec command. Follow these steps exactly.

User's prompt:

$ARGUMENTS

1. If the prompt above is empty, ask the user to describe the feature and stop.
2. Pass the user's prompt, unchanged, to the `product-manager` subagent in **CHECK mode**.
3. If it returns questions, show them to the user as a numbered list exactly as written and wait for the answers. Do not answer any question yourself and do not skip any.
4. Run the `product-manager` in CHECK mode again with the original prompt and all answers so far.
5. Repeat steps 3 and 4 until the product manager returns `NO GAPS`.
6. If the user answers "not sure" or "you decide" to a question, record that item under "Open questions" in the spec rather than deciding it silently. Pass these items to the product manager marked that way.
7. Run the `product-manager` in **WRITE mode**, confirming that CHECK mode returned `NO GAPS`, with the original prompt and all answers, to create `spec.md`.
8. Show the user the Assumptions, Acceptance criteria and Open questions from `spec.md`, and ask for approval or changes.
9. If the user asks for changes, run the product-manager in WRITE mode again with those changes, then show the sections again.
10. Do not start any build until the user approves. When they approve, tell them the next step is `/build`.

Model: the product-manager runs on Opus 5.5 at high effort. If a product-manager call fails, stop and report the exact error. Do not retry on a different model, and never use a model below Opus.
