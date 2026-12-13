# Code review: Round 3 (spec section 3.11, AC-146 to AC-175)

Assumptions: R-1, R-2, R-3 are approved; the spec's UAN-in-RTI-text rule is intended; review limited to `git diff 0de8c52..HEAD` (public, server, test).

`npm test`: 186 pass, 0 fail.

## BLOCKING
None.

## NON-BLOCKING
1. public/engine/template.js (pfHelp, near the end of the diff): `grievance` is always set, so the cut-fallback `S.orderLine1NoComplaint` is dead code. Harmless, but the fallback path is untested.
2. public/engine/template.js (pfIntroEn): `session.amount` and `session.uan` go into the English text without `toLatinDigits`. If the LLM or rules return Devanagari digits, they could reach the English text. Confirm they are normalised upstream in extract.js.
3. test/final12.test.js: when run against the pre-round commit 0de8c52 the file fails at import, so it does not prove each test fails individually without its fix. It is still a sound regression suite.
4. The grievance portal URL and the 4000 limit are unverified, as the spec allows. The "not checked" note is shown (public/app.js, `portal-note`).

## Checks that passed
- Early stop (`earlyStop`, extract.js ~102) is word-based, runs before any /api/llm call (dialogue.js ~908), and has info-path exceptions. No substring false positives such as "operation".
- server/llm.js: optional fields are cleaned or dropped, never a hard failure, so an invalid LLM reply falls back to the rules (`cleanOptionalExtract`, `cleanOps`, `withoutOptional`). Strict schemas keep `additionalProperties: false`. No key or UAN logging was found.
- No new `fetch`, `console`, storage, `innerHTML` or `eval` in public/ or server/. The new DOM text (grievance text, portal, office buttons) uses `textContent`, so no XSS.
- server/index.js, server/ics.js, api/, vercel.json and package.json are untouched.
- The `ops` path in dialogue.js applies rule corrections first and uses the LLM only when no rule matches. PF-only ops are filtered for other cases.

Unrelated: nothing found.

VERDICT: APPROVED
