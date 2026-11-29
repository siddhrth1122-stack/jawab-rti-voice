# Code review

## Round 1 (walkthrough fixes)

Scope: `git diff c71153e..HEAD -- . ':!*.md'` (public/app.js, public/engine/{authorities,dialogue,extract,strings,template}.js, public/index.html, public/styles.css, tests) against D-51 to D-59 and AC-97 to AC-105, plus commit fde6bb1 (server/llm.js:190). `npm test`: 114 pass, 0 fail. No browser run.

Checked and found correct:
- D-51: `speakOne` (app.js:415) clears its timer on `onend`/`onerror`. A late timer or a second resolve after cancel does nothing, because the promise has already resolved and `token !== speakToken` returns. A tap or a new `speak()` calls `cancelSpeech()` (token+1) first. On a timeout the loop cancels, stops and calls `setButton('ready')`, so the state cannot get stuck on Speaking. There is one utterance per sentence, and the limit is computed per utterance.
- D-56: reproduced by script (now 29 Nov 2026). A PF story with "march" and no year asks "Which year did you apply in?". "2025" gives March 2025. "2031" is ignored and the question is asked again. Tapping "I don't remember the year" goes to read-back with the year in `not_given`. The output says "March" with no year, Ready is Yes and "Not given: year applied" is shown. No year is filled in anywhere (`groundDate` drops any year that is not in the transcript).
- D-53: in the same run (answer "No"), the summary card and panel show "नहीं है / Don't have one" with `notGiven:false`/`chip:null`, the Not-given line leaves the number out, and Ready is Yes.
- D-54/D-59: `#lang-group` moves into s4 on capture (app.js:890-891), is hidden on review (:968), and goes back before `#number-group` in `renderMain` (:255). `renderFrame` then sets it hidden by kind. Every way out of s4 (`leaveDetails`) goes through `renderMain` or `renderOutput`, so it is never left hidden on the step-1 screen.
- English text: the new strings are on screen only. The template text is unchanged ("I applied for a PF claim in March."). fde6bb1: the regex only nulls ""/null/none/na/n/a strings before validation, which is fine.
- Changed existing tests only follow the D-53/D-54/D-57 wording. None were loosened.

### BLOCKING

None.

### NON-BLOCKING

1. public/engine/dialogue.js:227 with :239. The year question and the number question can be asked in the same round (Yes path, story with a month and no year: `last_asked` [number, year]). The LLM is sent `last_asked: ['number']`, so a reply of "2025" can come back as `number: "2025"`, and `groundNumber` accepts it, so the year would also become the claim ID. Not reproduced: the rule path is correct, and this needs the real model. Suggested fix: when `asked` includes `year` and `yearAnswer(t)` matches, do not take that same token as the number. Or ask the year in its own round.
2. public/engine/dialogue.js:239. With [number, year] asked, "number yaad nahi" also marks the year as not remembered (`isDontKnow` looks at the whole text). Suggested fix: mark the year as not remembered only when the year is the only fact asked, or when the button is tapped.
3. public/engine/dialogue.js:390. A read-back correction to a month only ("change the date to April") clears `year` from `not_given` but does not ask for the year. The output shows "April" and lists the year as Not given. No year is invented, but D-56's question is skipped. For the PM to decide.
4. public/engine/strings.js:385. The `YEAR_FACT` wording "आवेदन का साल / year applied" is not given in D-56 (the code comment says so). The PM should confirm it (shared rule 2).
5. public/engine/dialogue.js:254. After the three rounds the year is asked again with no limit (`rounds_used` goes past `MAX_ROUNDS`). The button stops this from being a dead end. FYI.
6. public/app.js:695 (`showPromptAboveBox`). It uses `window.innerHeight`. Android Chrome 108+ resizes only the visual viewport for the keyboard, so the prompt may still be under the keyboard. AC-101 does not need the keyboard. QA to check on a device.
7. public/app.js:1060. My RTIs line 1 is one text node ("EN / HI"), so it cannot show English larger (AC-100 "larger computed font size"). QA to judge whether this counts as a pair.

VERDICT: APPROVED

---

## Round 1 (29 Nov change)

Scope: `git diff 92506b1..HEAD -- . ':!*.md'` (public/app.js, public/engine/{dialogue,storage,strings,template}.js, public/index.html, public/styles.css, tests). Checked against spec.md AC-82 to AC-96, docs/decisions.md D-41 to D-50, design.md 4.6 and the 29 Nov design choices, architecture.md 17. `npm test`: 95 pass, 0 fail. No browser run.

Checked and found correct:
- No-number path: `setHasNumber` (dialogue.js:45) puts `number` in `not_given`; `missingFacts` and the `!s.not_given.includes('number')` gate in `handleFacts` stop any number being asked or taken from the story or answers (also the LLM reply). The read-back `set_number` correction still works and clears `not_given`. Reproduced with a script: "No" + PF story asks only `date`; "12 March 2026 ko aavedan kiya tha, number 55555" sets the date and leaves the number null.
- "Don't have": `dontHave` resolves one fact, returns no view while another asked fact is open, then moves on through `nextRound` without using a new round. Both taps on the PF story go to read-back with `not_given` [number, date] and Ready to file: Yes. The buttons come back after a nudge in the round (last_asked is unchanged).
- Also read: public/styles.css, the whole app.js diff, and the four changed existing tests. The test edits only follow the reworded D-43/D-48 lines, the eight filing steps and the new `badChars` field, so no assertion was loosened.
- RTI Online-safe English: the stored phone cannot hold a bad character, because `loadDetails` accepts only `^[0-9]{10}$` (storage.js:22) and the mobile cleaning produces the same. A script rendered all eight rows with Devanagari digits and Latin, Devanagari and apostrophe/# details. The template adds no disallowed character. A name or address outside the set is left out of the English block only. Devanagari digits become 0-9. Check 6 runs on `draft.en` only and lists each bad character. "Citizens Charter" has no apostrophe.
- Typed text: goes through `handleText`, so `llm` is passed only when `page.config.llm`. The LLM context has no details. Details-capture text goes to `onDetailsTranscript` only, and unsent text is cleared when the box changes screen (app.js:100).
- XSS: typed and spoken text, panel answers and LLM prompts are all set with `textContent`. The only HTML sinks are the constant `TICK_SVG` (app.js:148, 169).
- Tap handling: a second tap during the permission check cancels cleanly (`if (!holding) return`). Taps while "Working..." are ignored. A tap while the app speaks cancels speech and records. The 120 s timer is cleared in `onRelease`. A Chrome self-end keeps the interim text and restarts.

### BLOCKING

None.

### Open question for the main session (not decided here)

Q1. public/engine/dialogue.js:281 (`dontHave`). Take a round that asks the case together with the number and the date: the pension prompt, or "which department". Reproduced with a script: choose Yes, story "Meri pension ka paisa March se atka hai, koi jawab nahi", so last_asked is [case, number, date]. Tap both "don't have" buttons. `view` is null, the same prompt stays, and the case is still asked with its case buttons. The round ends only when the case is given. D-45 says the round ends "when every fact asked in the round has been resolved by buttons" and the app moves on "to the next round for a fact still missing, such as the case". That could mean either (a) the round stays open, as built, or (b) a new case-only round starts and uses one of the three rounds. If the product manager picks (b), this becomes BLOCKING. The user is not stuck either way.

### NON-BLOCKING

1. (Not run: no browser. QA to try.) public/app.js:676 (`onTyped`) with public/app.js:603-614 (`onPress`). Send is not locked while the first-time microphone permission prompt is open. During the prompt `holding` is true but `buttonState` is still `ready`, so the type box stays enabled. Steps to reproduce: (1) use AI mode with a fresh microphone permission; (2) tap the speak button so the permission prompt opens; (3) type a reply and press Send ("Working..."); (4) allow the microphone before the LLM replies. `onPress` then calls `setButton('ready')`, which unlocks the button and the type box while `handleTranscript` is still waiting. A second reply can then run at the same time and overwrite `session`. Suggested fix: in `onTyped`, return early when `holding` is true, or disable the type box while `holding`.
2. public/app.js:483-486 (`chromeRecorder` `onend`). If `rec.start()` throws on restart, the screen still shows "Listening... tap again to stop" but nothing is recorded until the user taps again. The text heard so far is kept. Suggested fix: show the stt-failed nudge or stop the recording when the restart fails. A repeated `network` error can also restart in a tight loop until 120 s. That loop was there before this change.
3. public/app.js:153-157 (`syncControls`). The type box is gated only on the D-44 answer, not on the language. Typing before a language is chosen is handled as Hindi (`speakLang()` defaults to `hi`). The spec does not forbid this (AC-82 gates only the speak button), so this is for information only.
4. public/app.js:360 (`showBlocked`). It hides `dont-have` but not `case-buttons` or `accept`. With D-7a, D-7i or D-7k showing during a follow-up or read-back, those buttons stay visible while the prompt or draft is hidden. Steps (not run): reach read-back, revoke the microphone, then tap the speak button. Suggested fix: add `case-buttons` and `accept` to the hidden list.

VERDICT: APPROVED

---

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
