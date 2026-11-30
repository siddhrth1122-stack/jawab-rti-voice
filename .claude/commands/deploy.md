---
description: Deploy a build that has passed QA and code review. Preview or staging first; production only with explicit confirmation.
---

You are running the /deploy command. Follow these steps exactly.

1. Require `qa-report.md` with every criterion PASS and `review.md` with verdict APPROVED. If either is missing, or any criterion is not PASS, or the verdict is not APPROVED, stop and tell the user what is missing.
2. Read the hosting target from `architecture.md`. If it is not stated (or `architecture.md` does not exist), ask the user and wait.
3. List what will be deployed, where, and which environment variables must be set (names only). Never print or store secret values. Ask the user to set them, and wait until they confirm.
4. Deploy to a preview or staging environment first where the host supports it, and give the user the link to check.
5. Never deploy to production, run a migration on a production database, or publish to an app store without the user's explicit confirmation for that specific action.
6. For app stores, prepare the release build and a checklist of what the user must do in the store console. Do not attempt the submission.
7. If any step fails, stop and report the exact error. Do not retry with a different approach without asking.
8. Finish with what was deployed, where, and what is left for the user to do.
