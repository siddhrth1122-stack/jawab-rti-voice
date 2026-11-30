# Code review

## 30 Nov night: D-71/D-72

Scope: `git diff e2f17e4..e3c8202 -- server public test` (574c167, e3c8202) against docs/decisions.md D-71 and D-72. `node --test test/`: 158 pass, 0 fail. No browser run.

Checked and found correct:
- Server (server/llm.js:72-73, 161-167, 230-234): `department_suggestion` is nullable, maxLength 100 in the schema; "null"/"None"/"N/A"/"" become null; anything not matching `^[A-Za-z0-9 ,.\-_()/@:&?\\%]{1,100}$` (the D-48 set without line breaks) becomes null and does not fail the reply; absent key still allowed. Only the `questions` task is touched; extract/correct (stuck path) unchanged.
- Prompt injection / D-1: the information text stays the only input; the suggestion is bounded to 100 chars of the D-48 set on both sides, is shown in the confirm prompt, and is written only to `session.department` (the slot his own answer uses), only after "Yes", an accept phrase, or not at all. The prompt tells the model not to put the office into the questions; the questions go through the unchanged `gateQuestions`. No LLM-written fixed RTI text.
- Client re-check (public/engine/dialogue.js:418-423): cleanValue, length <= DEPARTMENT_MAX, `rtiOnlineBadChars`, `needsLatin` (Devanagari), D-63/D-69 state check with central markers; any failure gives null and today's flow.
- No key: `opts.llm` null skips the block. Failure/timeout: `callLlm` returns null, so `suggestionOf(null)` is null and `infoNext` runs as before. The only change is that the department prompt now waits for the questions reply (accepted by D-72 item 3).
- Confirm prompt does not touch `info_prompts` (D-72 item 1). "No" button and bare no/nahi/nahin/नहीं (punctuation and case ignored) show `INFO.department` and store nothing (D-72 item 2).
- Double tap (public/app.js:305-317): `pickingSuggestion` guard plus `suggestionButtons` returning [] once `info_asking` leaves 'suggestion', so a later tap is a no-op (D-72 item 4).
- Stuck path: `handleInfo` is info-path only; the shared case-button area only adds the confirm buttons when `info_asking === 'suggestion'`, and the click picks `onPickCase` otherwise.

### Issues

1. NON-BLOCKING (needs a main-session ruling). public/engine/dialogue.js:490-493. An accept word followed by an office name takes the LLM's office, not his.
   Repro (scratchpad script, LLM stub suggesting "Ministry of Jal Shakti"): at the confirm, type "Haan, Ministry of Finance" or "ok Ministry of Finance". The result is phase readback, department "Ministry of Jal Shakti". `isAccept` matches a D-2 word at the start of the reply, so this is the literal D-2 rule. But D-71 also says "Saying or typing an office name instead is treated as his own department answer". The two rules conflict for this input. On the info path the read-back cannot correct the department.
   Suggested fix (if ruled): at the confirm, count it as "Yes" only when the whole reply is an accept phrase, the same way D-72 treats a bare "no".
2. NON-BLOCKING. public/engine/dialogue.js:494. "no, Ministry of Finance" is stored as the department "no, Ministry of Finance", and "नही" (no chandrabindu, a common way to type it) is stored as the department "नही" and then gets the English-letters prompt. Both follow D-72 as written ("alone", four listed forms). Suggested fix (if wanted): strip a leading no-word before an office name, and add "नही" to the list.
3. NON-BLOCKING. public/app.js:309-316. If `pickSuggestion` throws, `r` is undefined and `session = r.session` throws. Today nothing inside throws (`callLlm` and the questionsReply await both catch), so this cannot be reproduced. Suggested fix: `if (!r) return;`.
4. NON-BLOCKING. server/llm.js:162 and public/engine/dialogue.js:420. A suggestion made only of punctuation (for example "." or "-") passes both checks and would be shown as the office. Suggested fix: require at least one letter A-Z/a-z.

No BLOCKING issues. No change beyond D-71/D-72, no secret, no auth/DB/migration in scope.

VERDICT: APPROVED

## 30 Nov evening: D-70

Scope: `git diff cbe1345..f91cfee` (1f93eb8, 3a71574, 466a839, f91cfee) against spec.md AC-131 to AC-145 and docs/decisions.md D-70. `npm test`: 149 pass, 0 fail. No browser run, so the pixel criteria (AC-131 heights and overflow, AC-132, AC-133 bar at most 128 px, AC-134, AC-141, AC-143) were not measured in review.

**What I checked and found correct**
- Scope (AC-144): the only change outside index.html, styles.css and app.js is the four D-70 label pairs added to public/engine/strings.js:219-223, word for word as D-70 lists them. No existing string, engine, dialogue, server or RTI-text code changed. The app.js changes are display-only: moving the notices block into or out of the fold (app.js:269-272), closing the output folds (app.js:841) and closing the notices folds on Start again (app.js:943).
- Tests: change29.test.js:125-127 swaps the order only on S3 (paste line, copy-en, text-en, Hindi line, text-hi, copy-hi). The full strict order is still asserted, and S6 keeps the old order. change29.test.js:408 now requires accept before transcript, which is AC-137, instead of after edit-note. info.test.js:105 only moves its anchor to the new neighbour. No check was dropped or loosened.
- A: `#case-buttons` is a 2-column grid with an 8 px gap. Buttons keep `compact` (min 64 px). Case buttons, then "don't have" (including "I don't remember the date", which is its own full-width group), sit directly after `#prompt-area` and before the transcript.
- B: `.hold` is 80x80 at every width, including `.inline` setup and S4 capture. The label is beside it in one row. The pulse is a scale of the element, so it follows the circle. Padding is 144 px (128 + 16) on `#s1 .content` and `#s4.capture .content`. The 80 px button is well above a 44 px tap target, keeps its aria-label and keeps the `button:focus-visible` ring.
- C: `#notices-fold-s1` is hidden in phase `story` (the notices stay in place, with no summary) and holds them otherwise. `#notices-fold-s2` wraps the S2 notices. Both start closed after a load, and `startAgain` closes them. The output legal line is unchanged.
- D: the DOM order is prompt, accept, start-again-s1, transcript, next-step, hold-slot/type box, questions-header, draft. accept and start-again-s1 are shown only in read-back (app.js:264-265), so follow-up is unaffected.
- E: the three folds match AC-138 to AC-140 order. `renderOutput` closes them each time S3 is shown, including the return from Add my details. Copy uses `o.en` / `o.hi` (app.js:885-886), not the DOM, so copying while folded copies the full text.
- Fold controls: native `<details>`/`<summary>` (tap and Enter/Space work natively), `min-height: 48px`, a ▶/▼ marker, a `summary:focus-visible` outline, and labels filled through `fillPair`, so AC-100 ordering and sizing apply.
- `nudgeSetup` (app.js:688) and its call in `onPress` are untouched. `#lang-group`, `#number-group` and `.next-step` are not moved.
- Also confirmed: `caseButtons` (dialogue.js:331) returns buttons only in phase `followup`, so every case-button prompt gets the folded notices and the type box below hold-slot. `showScreen('s3')` is called only from `renderOutput` (app.js:840), so no path reaches S3 with a fold left open. No stale 160/240/270/286 px constants remain. `git diff --stat ded5d33..f91cfee` outside docs and tests lists only the three public files plus strings.js. The changes match the design.md amendments listed in D-70.
- Other screens: new rules are scoped to `#hold-bar`, `#case-buttons`, `.fold` and `#s1.two-col .notices-fold`. The `.hold` change applies only to the one hold button. At ≥768 px two-col, the fold spans both columns as `.notices` did before.

### NON-BLOCKING

1. **public/styles.css:367-368: the fold marker is CSS generated content (`content: "\25B6"` / `"\25BC"`).** Some screen readers (VoiceOver, NVDA in browse mode) read it aloud as "black right-pointing triangle" before the label, although `<summary>` already announces expanded/collapsed.
   - Reproduce: VoiceOver on iOS Safari, swipe to any D-70 summary. The triangle name is read before the label.
   - Suggested fix: `content: "\25B6" / "";` (with the same alt-text form for `\25BC`), or put the marker in an `aria-hidden` span.
2. **public/index.html:108, 134, 173, 179, 198 with app.js:59-68: `fillPair` puts `<p class="hi">`/`<p class="en">` inside `<span data-pair>` inside `<summary>`.** `<p>` is not phrasing content, so this is invalid HTML. It is built by script, so browsers render it fine. Cosmetic only.
   - Suggested fix: accept as is. It has no functional impact.
3. **Not measured in review: AC-131 (group ≤600 px, no label overflow at 360 px), AC-132, AC-133 (bar ≤128 px at 375x812 in all four states, label beside the button), AC-134 (0 to 64 px gap above the bar), AC-141 and AC-143 heights.** The 144 px padding holds only if the bar really is ≤128 px. A two-line Hindi plus English label in about 232 px beside the circle should fit, but QA must measure it.
4. **No new test covers the D-70 structure** (case buttons directly after the prompt, the fold elements and their labels, folds closed in `renderOutput`/`startAgain`). The existing tests were re-encoded, not weakened. Suggested: QA covers AC-131, AC-135 and AC-137 to AC-142 in qa-report.md.

### BLOCKING

None.

VERDICT: APPROVED

## 30 Nov change

Scope: `git diff 5add298..HEAD -- . ':!docs' ':!*.md'` (61c203f, e69d8a8, c19d579, e3bc29f, f8478ad, 3db9b5a) against spec.md AC-106 to AC-130, decisions D-60 to D-69 (D-67 to D-69 win over earlier wording), architecture.md §19 and design.md §11. `npm test`: 148 pass, 0 fail. No browser run and no Vercel preview run.

**What I checked and found correct**
- Keys: `STT_API_KEY` is read only in server/config.js, sent only in the `api-subscription-key` header (server/sarvam.js), and never appears in public/ or api/ or any response body. Log lines carry only provider, pieces/parts, char/byte counts, outcome and `errorOutcome`'s name/code. They hold no query string, text, audio or upstream body.
- Size limits: I probed them against a live `createServer` with no keys. `/api/transcribe` with 5 MiB returns 413. `/api/speak` with a 20 KB body returns 413 (16 KiB `LLM_LIMIT`). `/api/speak` with no key returns 503 `tts_not_configured`.
- WAV splitting (server/sarvam.js `splitPcm`): n = ceil(bytes / 928000), with equal pieces on sample boundaries, as D-68 Q-S1 requires. I checked 1 s, 29 s, 29.001 s, 30 s, 58.5 s, 60 s and 120 s. Each gives 1, 1, 2, 2, 3, 3 and 5 pieces, every piece is at most 928,000 bytes, and the pieces always add up to the input length. Pieces run in parallel, an empty piece is skipped, all-empty gives 200 with empty text, and any failure gives 502 (D-68, D-69). Odd, zero or missing `data` gives 400 `bad_audio`.
- TTS: text is split greedily at spaces, and a word that is too long is cut at the limit. There is a 9 s deadline across all parts. Joined WAVs must share `fmt`, there is a 4 MiB cap, and the response is sent with `no-store`. Browser `playServer` falls back on a non-200 status, an empty blob, a fetch abort after 10 s, `play()` rejecting or an `error` event. After a fallback, the rest of the utterance stays on `speechSynthesis`. The D-51 watchdog covers server playback (public/app.js:460), and a timeout goes to Ready. `cancelSpeech` aborts the fetch and pauses the audio.
- LLM `questions` task: the request has exactly the keys `task` and `transcript`, and the transcript is 1 to 1000 characters. Department and saved details are not sent: the browser sends `context: undefined`, which `JSON.stringify` drops. The system prompt says the transcript is data. The output reaches the RTI text only through `gateQuestions`, which applies the D-48 character set for English, rejects `{`, `}` and line breaks in Hindi, enforces 300 characters and 1 to 5 equal-length lists, and rejects any digit run not in his text. This is within D-61's allowance.
- Vercel: the wrappers hold no logic, and `apiPath` pins the routing. The query is still read from `req.url` (`lang`, `case`, `department`). The raw stream goes through `readBody`, and `req.body` is never touched. `maxDuration` is 60/60/20 as D-68 Q-S5 sets it. `engines` is "24.x".
- Docker with no .env: `readConfig({})` gives `stt`/`tts` false, and `/api/config` returns `{"wispr":false,"llm":false,"stt":false,"tts":false}`. The Dockerfile is unchanged and does not need `api/`. docker-compose uses `:-` interpolation.
- Stuck path: the path defaults to `stuck` in `newSession` and is never stored. With the path set to stuck, every new branch (`renderDraft`, `readyCheck`, `readbackScript`, `buildOutput`, `casePanel`, `handleReadback`, `handleTranscript`) falls through to the old code. The `lang-group` move keeps the same DOM order, and the ICS `description` gives the same text when `ministry_department` is not empty.

### NON-BLOCKING

1. **server/index.js:79 with server/ics.js:22: the `.ics` department accepts control characters, and a bare CR reaches the file unescaped.**
   - Reproduce: `GET /api/reminder.ics?case=info&department=Ministry%20X%0DEND:VEVENT%0DBEGIN:VEVENT%0DSUMMARY:evil` returns 200. The DESCRIPTION line contains raw `\r` characters, because `escapeText` only escapes `\r?\n`.
   - Impact: the app itself never sends this, because `cleanValue` collapses `\s`. A crafted link could still make a calendar file with injected structure for parsers that treat a lone CR as a line break.
   - Suggested fix: reject a `department` that contains any C0/C1 control character (400 `unknown_case`), or make `escapeText` also map a lone `\r`.
2. **server/llm.js:198: the transcript is wrapped in `<transcript>` tags without escaping.** A transcript that contains `</transcript>` can close the tag early. This is the same pattern as the existing `extract` and `correct` tasks, and `gateQuestions` limits what reaches the RTI text, so the impact is small.
   - Suggested fix (optional): send the transcript JSON-encoded, or strip `</transcript>` from it.
3. **Open proxy spend on `/api/speak` and `/api/transcribe` (Sarvam).** Any visitor can spend the Sarvam credit, for example with up to 2500 characters per `/api/speak` call. This matches architecture §0 item 9 and §10 (no login, no rate limit, Open question 6), so it is not a defect. Siddharth should know about it before the live link.
4. **Unverified on a Vercel preview (architecture §19.10 checks 1 to 4)**: whether the raw body stream can be read, whether the `/api/reminder.ics` rewrite keeps the query string, and whether `maxDuration` takes effect. This could not be checked in review.

### BLOCKING

None.

VERDICT: APPROVED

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
