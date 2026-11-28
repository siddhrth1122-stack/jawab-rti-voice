# Code review

## Round 2 (29 Nov, B1/B2 re-check)

Scope: `git diff 24be9d7..HEAD` (commits 6a92de6, 03806d1). Changed files: design.md, docs/decisions.md, qa-report.md (new), review.md (new). No code or test file changed (`git diff --stat`).

- **B1 resolved.** The D-2 amendment now lists नहीं, nahi, nahin, मत, mat, no, not and says "न" is not a negation. This equals `NEGATIONS` in `public/engine/extract.js:113`. Checked: `isAccept('ठीक है न')` is true, `isAccept('बिल्कुल नहीं')` and `isAccept('theek hai nahi')` are false. This also settles the related NON-BLOCKING note on nahi/nahin/mat.
- **B2 resolved.** design.md §6A.1 ("kept visible until the next press starts") and §6A.2 ("Last transcript ... cleared on Skip, Delete or the next press") match `public/app.js:639` and `:691`, and the clearing at `:411` (press), `:921` (Skip) and `:748` (Delete). Consistent with spec AC-62 ("Each transcript is shown").
- **NON-BLOCKING.** 03806d1 also changes design.md §4.3A for M-MIC and M-I (explanation "none"). This was outside B1/B2. It is doc-only, matches the current build and settles QA Observation 1. The designer or PM should confirm it.
- Round 1 N1 to N5 are unchanged and stay NON-BLOCKING.

VERDICT: APPROVED

## Round 1 (28 Nov change)

Scope: `git diff 7de4b00..HEAD -- . ':!*.md'` (HEAD 24be9d7), reviewed against spec.md §3.7 and AC-51 to AC-81, docs/decisions.md D-34 to D-40 and the D-2 amendment, design.md (changed sections), and architecture.md §17 and §18. `npm test`: 72 pass, 0 fail. No browser tests were run (QA is running in parallel).

### Assumptions
- The D-2 amendment's negation list (नहीं, मत, न, no, not) is the authority for K2.
- design.md §6A.1 and §6A.2 are the authority for the details-screen transcript behaviour. AC-62 says "Each transcript is shown" and does not say how long it stays.
- Server code is unchanged in this range (confirmed with `git diff --stat -- server/`), so the server-log part of AC-69 rests on the existing §14 behaviour.

### What was checked and found correct
- **Wording, word for word:** every new `S.*` string, the `FRAMES` headings, explanation and next-step lines, the D-36 overrides, the tracker text for steps 1 to 6 and the `DETAILS_BLOCK` words were matched by script against decisions.md and design.md. All match. The D-40 line equals the template with the D-38 + D-39 {X} filled, in both languages. "saves nothing" and "कुछ भी सेव नहीं करता" appear nowhere under `public/`.
- **Privacy (AC-68, AC-69, AC-78):** `/api/llm` still gets only `{ task, transcript, context }` (app.js:244-252). The details capture returns from `onRelease` before `handleTranscript` (app.js `forDetails`), so details transcripts never reach `/api/llm`. `readbackScript` gets no details. The details screen speaks only prompts and D-7 or mobile messages. `storage.js` makes no request and does not log. There is no `console.*` call in app.js or the engine.
- **localStorage failure:** every `localStorage` access in storage.js, including reading the property itself, is inside `try/catch`, and writes return true or false. Save failure keeps `page.details` (AC-71). Entry failure shows `#rti-save-failed` (AC-77). Delete failure clears memory and re-reads the list (§17.3).
- **XSS:** every saved or spoken value goes into the DOM through `textContent` or `append(string)`. The only `innerHTML` is the constant `TICK_SVG` (app.js:88).
- **Upsert by `rti_entry_id`** keeps `id` and `created` (AC-67, AC-72). The copy handlers are rebound to the rebuilt texts on each `renderOutput`.

### BLOCKING

**B1. The D-2 amendment negation "न" is missing (deviation from decisions.md D-2 amendment).**
- File: `public/engine/extract.js:113`
- Reproduce: `node -e "import('./public/engine/extract.js').then(m=>console.log(m.isAccept('ठीक है न'), m.isAccept('हाँ न')))"` prints `true true`. Under the D-2 amendment ("… the next word is a negation (नहीं, मत, न, no, not)") both must be `false`.
- Suggested fix: add `'न'` to `NEGATIONS`, add a failing test first (`isAccept('ठीक है न') === false`), then re-run. If the product manager meant to leave out "न" (because "ठीक है न" is often a tag question meaning "it's fine, right?"), the D-2 amendment has to be changed instead. That is a product-manager decision, not the developer's.
- Related, NON-BLOCKING: the list also adds `nahi`, `nahin` and `mat`, which the amendment does not name. They are the romanised forms D-2 uses elsewhere, but they go beyond the amendment as written. The PM should add them to the amendment or they should be removed.

**B2. Details screen: the accepted transcript stays shown, and is shown on the review (deviation from design.md §6A.1 and §6A.2).**
- Files: `public/app.js:639` (`nextField`, "the accepted transcript stays shown") and `public/app.js:691` (`$('d-review').prepend($('d-transcript'))`).
- Reproduce (by reading the code; no browser run): say a name and get it accepted. The next field's prompt shows with the name transcript still visible, and the review shows the last transcript above the fields. design.md §6A.1, row "Success (field accepted)", says the transcript card is "cleared". The §6A.2 review layout has no transcript card.
- Suggested fix: either follow design.md (clear `dc.transcript` on acceptance and do not move `#d-transcript` into the review), or have the designer or PM amend design.md §6A.1 and §6A.2 to match. The commit message cites AC-62, but design.md already meets "each transcript is shown" in the Working, Speaking and error states.

### NON-BLOCKING

**N1. K1 also skips the `{` / `}` part of D-6 check 3 for the block.**
- File: `public/engine/template.js:83-86`
- D-6 check 3 says neither text may contain `{` or `}`. Check 3 now runs only on the text without the block, so a saved value containing a brace (for example one edited by hand in `localStorage`, since `loadDetails` accepts any non-empty string) passes check 3.
- Suggested fix: keep `undefined|null` on `base` (the "nullah" fix) and run `/[{}]/` on the full `draft`.

**N2. `crypto.randomUUID()` exists only in secure contexts.**
- File: `public/app.js:535`
- Over plain http on a LAN IP (not localhost, not https), `crypto.randomUUID` is undefined. `saveCurrentEntry` then throws at the end of `renderOutput`, the AC-77 message is not shown, and `leaveDetails` skips its step-6 restore. Architecture §17.1 names `randomUUID`, so this is not a deviation.
- Suggested fix, if wanted: wrap the call so a failure is handled as an AC-77 save failure.

**N3. The D-7l skip matches anywhere in the answer.**
- File: `public/app.js:671`
- `isDontKnow` is a contains-match. Reproduce: `isDontKnow('Gali 4, पता नहीं वाली गली')` returns `true`, so an address containing "पता नहीं" is skipped instead of saved. This follows D-7l as written. Reported for the PM.

**N4. Name and address cleaning leave a leading "है" or "hai" (spec gap, not a code deviation).**
- File: `public/engine/extract.js` (`stripPhrases`)
- Reproduce: `cleanName('मेरा नाम है रमेश')` returns `"है रमेश"`. This is a common Hindi word order, and the result goes into the RTI text. D-38 removes "hai" only at the end, so the code follows the spec. Reported for the PM.

**N5. Back from S4 to S3 always rebuilds S3.**
- File: `public/app.js` (`leaveDetails`)
- With nothing saved, the result looks the same, but the copy feedback is reset and the entry is upserted again. This is harmless. design.md says S3 "is shown as it was".

### Regressions
- `npm test`: 72 pass. The AC-7 and AC-24 test edits match the changed ACs. No server change. The original flow keeps the same `handleTranscript` path, with `details` added as an option that defaults to null.

VERDICT: CHANGES REQUIRED
