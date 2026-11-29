# QA report

## Round 1 (29 Nov change)

Build: branch `build/jawab`, code at 7b9a8ae (HEAD is now 1593374, which only adds docs/decisions.md and review.md). Spec: spec.md AC-82 to AC-96, changed AC-9, 10, 11, 23, 28, 29, 31, 62, 66, 69, 80, and AC-94 (regression).

### Assumptions
- spec.md is the authority. Where the spec's AC-28 gives a short English list, the word-for-word D-48 steps in docs/decisions.md are used.
- Headless Chrome (`/Applications/Google Chrome.app`) driven over the DevTools protocol at 360x740 and 1024x768 (also 768 and 1280 for AC-92) against `PORT=3123 node server/index.js` (started and stopped by me; port 3000 untouched, still answering 200). Server config in this run: `{"wispr":false,"llm":false}` (no-key mode).
- `webkitSpeechRecognition`, `speechSynthesis` (hi-IN and en-IN voices), `getUserMedia`, `permissions.query` and `clipboard.writeText` were stubbed. Typing in the D-46 box was the main input path. No real microphone, real voice, real recogniser or real clipboard was used.
- No source or test file was edited. Scripts are in the scratchpad `/private/tmp/claude-501/qa/`.

### Test suite
Command: `cd /Users/siddharthprakash/Desktop/RTI && npm test`
Result: `tests 95, pass 95, fail 0, cancelled 0, skipped 0` (about 20.5 s). Tests changed since 24be9d7: new `test/change29.test.js`; edits to `rework.test.js`, `server.test.js`, `template.test.js` (listed in the plan) and `details.test.js` (3 lines, not listed in the plan, but it is the AC-89 change: the Devanagari name is left out of the English block).

### End-to-end flows
1. English, "No", typed "My passport application has been stuck since March", button "I don't remember the date", accept (typed "theek hai" in other runs; here the accept step was the typed phrase). Run at 360 and 1024. First prompt asked only the date, shown English first (20 px) over Hindi, spoken en-IN. Output "Ready to file: Yes", number and date under Not given. English text: 1009 characters, **0 characters outside the allowed set** (`BADCHARS []`), "Citizens Charter" present.
2. Hindi, "Yes", story "Mera PF ka paisa March se atka hai, claim number 55555, do baar office gaya". Prompt asked only the date, spoken hi-IN; tapping the date button went to read-back (claim ID 55555 read back), output shows 55555 in both texts, English first.

### Verdicts

| AC | Verdict | Evidence |
|---|---|---|
| AC-82 | PASS (real Chrome recognition UNVERIFIABLE) | Empty storage: both buttons `aria-pressed=false`, hold and type box disabled. Choice shows an SVG tick and `aria-pressed=true`. Stub `start()` saw `hi-IN` after Hindi and `en-IN` after English. After reload English is still selected. With the `localStorage` getter throwing, the choice works and the flow reached the output screen. `jawab.lang` is the only choice key. app.js:459 sets `rec.lang` from the choice; no other `hi-IN` in app.js. |
| AC-83 | PASS (stub only; real recogniser UNVERIFIABLE) | Labels "दबाइए और बोलिए / Tap and speak", "बोलिए… रोकने के लिए फिर दबाइए / Listening… tap again to stop", "बोल रहा हूँ… जवाब के लिए दबाइए / Speaking… tap to reply" seen. Result, 5.2 s gap, self-end (recognition restarted, interim text kept), more results, second tap: transcript "Mera PF ka paisa March se atka hai claim number 55555" at 360 and 1024. |
| AC-84 | PASS | Main (both variants), follow-up, read-back, D-7a, D-7i, strip item 1 and details next-step lines match D-43 (DOM). `grep` of public/, server/, README.md and each served file (`curl`) for the five banned phrases: 0 hits. |
| AC-85 | PASS | Question and Yes/No wording present; hold and type box disabled until both choices made; after reload the number answer is unselected and hold disabled; after "Start again" both unselected, hold disabled, language kept. |
| AC-86 | PASS | "No": first prompt date only, one button. "12 March 2026 ko aavedan kiya tha, number 55555": date set, 55555 appears in neither text, no number part, summary "नहीं बताया गया / Not given". "number badlo, number hai 12345" sets 12345 in both texts. 360 and 1024. |
| AC-87 | PASS | Both buttons with the exact labels. Tapping both goes to read-back with no typing; output "Ready to file: Yes", "Not given: क्लेम आईडी, आवेदन की तारीख़"; not asked again. Typed Tamil: D-7f message and both buttons stay. Pension prompt shows the number and date buttons plus 3 case buttons. |
| AC-88 | PASS | Type box with "या यहाँ लिखिए / Or type here" and "भेजें / Send" on main, follow-up, read-back and details capture. Mic denied + "Yes": typed "My passport application has been stuck since March", "pata nahi", "theek hai" reaches the output; transcript shown. Typed "PF" gives D-7b ("Sorry, I didn't catch that"); Tamil gives D-7f. |
| AC-89 | PASS | Saved name "रमेश कुमार", address "१२ गांधी नगर, दिल्ली", mobile 9876543210, number "१२३४५": English text has 0 disallowed characters, "Citizens Charter", "12345", ends "Applicant:\nMobile: 9876543210" with no name or address; Hindi block has both. Left-out messages shown for name and address. Details screen shows the D-48 English-letters line. |
| AC-90 | PASS | English paste line and text above the Hindi post/print line and text (text-en top 1641, text-hi top 3091 at 360). The My RTIs entry screen (s6) shows the English line first. Wording matches D-48. |
| AC-91 | PASS (by unit test) | The UI strips "#" from a typed number ("claim number #55555" gave 55555 and "Ready: Yes"), so the browser route was not available. `test/change29.test.js:83` passes: check 6 fails on "#", lists "#", shows the D-48 line; Hindi never affects it. |
| AC-92 | PASS | 1280: prompt x 160-722, panel x 746-1120. 1024 and 768 also side by side, no overlap. 360: panel below the prompt, collapsed at first, opens and closes on its heading (`aria-expanded`). Rows update after each answer (date "12 मार्च 2026", answers list). No panel on the output screen. `localStorage` holds only `jawab.lang` (plus details after save). After "Start again" the panel is hidden and rebuilt from the new session. |
| AC-96 | PASS (real en-IN voice UNVERIFIABLE) | English chosen: follow-up, D-7b, D-7f and read-back all spoken with lang en-IN; read-back speaks "Question 1:" to "Question 4:", never the applicant block. English shown first, 20 px vs 16 px. Hindi chosen: spoken hi-IN as before. Next-step lines are not spoken. |
| AC-9 | PASS | No recogniser, no key: hold disabled, "Speech to text: key not set", "This browser cannot recognise speech; open it in Chrome", D-7i next-step line. Type box disabled until both choices, then enabled; typed run reached output "Ready to file: Yes". |
| AC-10 | PASS (stub) | One tap starts, second stops, transcript shown (see AC-83). |
| AC-11 | PASS (stub, timer shortened) | A 120000 ms `setTimeout` is armed on start. Shortened to 1.5 s for the test: recording stopped by itself and the story was handled. A real 120 s run was not done. |
| AC-23 | PASS | Each text has its own copy button; the clipboard stub received text equal to the displayed English text, then the Hindi text. English Q3 "Citizens Charter". |
| AC-28 | PASS | Eight D-48 steps shown in order with the ministry and authority filled in; suite test "AC-28 (changed 29 Nov)" passes. Note: spec AC-28 lists a short English paraphrase; the build follows the word-for-word D-48 text. |
| AC-29 | PASS | "Ready to file: Yes" in the runs above; `readyCheck` with "#" returns failed [6] (test at change29.test.js:83). |
| AC-31 | PASS | Permission denied: D-7a message, "फिर कोशिश करें / Try again" visible, D-43 override line, hold disabled, typing completes the flow to the output. |
| AC-62 | PASS | Details screen asks name, then address, then mobile; typed answers shown; typed details made only `/api/config` requests. |
| AC-66 | PASS | With details saved both texts end with the D-38 block after a blank line following the Section 6(3) line (English without the left-out lines, per AC-89). |
| AC-69 | PASS for no-key; LLM part UNVERIFIABLE | Request log of a full run with typed details: only `GET /api/config`; no body carried the name, address or mobile. LLM mode needs a key, not set. |
| AC-80 | PARTIAL: README PASS, deck clause UNVERIFIABLE | README.md line 50 names the language choice and `localStorage`; deletion, spoken-details and priority 2 and 3 text kept; no "saves nothing" in README. No pitch deck file exists in the project, so that clause cannot be checked (same as Round 1, 28 Nov). |
| AC-94 | PASS for what can be checked; see the UNVERIFIABLE list | `npm test` 95/95. Old tests changed only as listed above. Browser runs above exercise AC-6 to AC-38 style flows (story, follow-up, "pata nahi", read-back and correction, accept, output, copy, My details, My RTIs entry) with no regression. Not re-run in a browser: AC-1 and AC-2 (docker compose was not run; the packaging tests pass), AC-39 and AC-40 (need a key), AC-48 to AC-50 (UNVERIFIABLE already in the 28 Nov round). |
| AC-93, AC-95 (P2, not in the task list) | not assessed | See observation 2. |

### UNVERIFIABLE (need a real microphone, voice or key)
Real Chrome `hi-IN` and `en-IN` recognition and a real 5 s pause (AC-82, AC-83); a real 120 s recording (AC-11); real en-IN and hi-IN voices (AC-96); LLM mode (AC-39, AC-40, AC-69 LLM part); pitch-deck clause of AC-80; AC-48 to AC-50.

### Observations (not FAIL)
1. The first tap on the speak button in a fresh browser only asks for microphone permission (existing `ensureMic` behaviour); recording starts on the next tap. Not changed by this build; AC-83 does not describe it.
2. Commit 7b9a8ae builds the P2 items (AC-93 case buttons, AC-95 keep-ready line), but the "29 Nov change: plan" section in assumptions.md says P2 is not built. They are in spec.md, so this is not a spec breach, but the plan text is out of date.
3. The story extractor ignores short numbers: "claim number 77777" is taken, "claim number 777" and "#55" are not. Not covered by any AC in this change.
4. `.env` exists in the project folder (git-ignored). Server config shows both keys off, so the runs are no-key mode.
5. After "Start again" the hidden panel's DOM still holds the previous text until the next follow-up screen rebuilds it. It is hidden and not stored, so AC-92 is met in effect.

No FAIL found.

QA RESULT: ALL PASS (no FAIL; the UNVERIFIABLE items above need a real microphone, a key or the deck, and AC-80's deck clause and AC-48 to AC-50 stay open)

---


## Round 1 (28 Nov change)

Build: branch `build/jawab`, HEAD 24be9d7 (before the change: 7de4b00). Spec: spec.md AC-51 to AC-81, changed AC-7, AC-24, AC-54, and AC-60.

### Assumptions
- spec.md, docs/decisions.md D-35 to D-40 and design.md are the authority for wording and layout.
- Browser checks used headless Chrome driven over the DevTools protocol at 360x740 (mobile emulation, `innerWidth` = 360). `SpeechRecognition`, `speechSynthesis` and `clipboard.writeText` were stubbed to record text. No real microphone, real voice or real clipboard was used. Anthropic and Wispr Flow were replaced by local stub servers that return 500.
- Contrast was computed from the rendered colours with the WCAG formula, for every text node and the hold-button icon in each state. No separate WCAG checker tool was used.
- No source or test file was edited. The test scripts were kept in the session scratchpad, so the FAIL/UNVERIFIABLE notes below give manual steps.

### Test suite
Command: `cd /Users/siddharthprakash/Desktop/RTI && npm test`
Result: `tests 72, pass 72, fail 0, cancelled 0, skipped 0` (duration about 20 s).

### Verdicts

| AC | Verdict | Evidence |
|---|---|---|
| AC-7 (changed) | PASS | Main screen shows the D-40 line with {X} = "your details (name, address, phone) and your past RTIs", matching the decisions.md template word for word (DOM text checked at M-0). Test "AC-6, AC-7 (changed 28 Nov)" passes. |
| AC-24 (changed) | PASS | Runs with no saved details: both texts end at the Section 6(3) line, no block (browser run, "S3 before: block? false"). Test "AC-24 (changed 28 Nov)" passes. With details saved, AC-66 applies. |
| AC-51 | PASS | Tracker (six segments, "चरण n / 6: name", "Step n of 6: name") rendered on the main screen, follow-up, read-back, output, M-MIC (D-7a), D-7d and D-7e no-draft screens. Done = tick SVG, current = filled number (`--info`), upcoming = outlined number. |
| AC-52 | PASS | Browser runs: story step 1 (also while listening); follow-up, pension prompt, two-case prompt, D-7d, D-7e step 2; read-back step 3; step 4 while the hold button is held in read-back; step 3 again after "number badlo" and after a D-7h nudge; output step 5; after the .ics click step 6 with all six segments ticks. |
| AC-53 | PASS | Heading, explanation and next-step lines on each screen match D-36 (all D-35 to D-40 strings found verbatim in docs/decisions.md). Hindi above English. 0 of 11 spoken lines in a full run were frame lines. D-7a and D-7i show the override next-step line. See Observation 1. |
| AC-54 | PASS | Main screen order by position: heading, next-step, D-27 line, My details / My RTIs buttons, strip. The strip has three numbered items with the D-36 wording and three inline SVGs, and shows at step 1 only (hidden at steps 2 to 6, S2, S3). Not spoken. |
| AC-55 | PASS | Summary card above the texts with five rows. Values equal the texts: "12 मार्च 2026 / 12 March 2026", number 123456789, PF authority and ministry. With "pata nahi" both number and date show "नहीं बताया गया / Not given" as chips. Fee "₹10 / Rs 10". |
| AC-56 | PASS | `:root` holds every D-35 property with the D-35 value. Computed hold-button colours: ready #C2410C, listening #1E3A8A, working #4B5563, speaking #6D28D9, disabled #E5E7EB with #4B5563 text; each state keeps its label. "Ready to file: Yes" is `--success`, "No" and "Not given" are `--warning`, D-7 messages are `--error` (CSS and screenshots). |
| AC-57 | PASS | No pair below 4.5:1 (lowest 4.92). Scanned: M-0, listening, follow-up, D-7b nudge, read-back, D-7h, AC-21 refusal, M-MIC, M-I, M-WE, no-voice notice, D-7d, D-7e, output Yes/No/Not given/Copied/Copy failed/save-failed, details screens (capture, messages, review, saved, confirm, all skipped, save failed), My RTIs (empty, list, confirm), entry screen, and the hold button in all five states. |
| AC-58 | PASS | At 360 px, `documentElement.scrollWidth` = 360 on every screen above, and no element's rect passes 360 (including a 3000+ character address and a 120-character unbroken word in the details, texts, list and entry screens). |
| AC-59 | PASS | Every request in all runs was to the app's own origin (`http://127.0.0.1:3123`). A grep of public/*.html, *.css, *.js finds no other origin; the font stack is local. Test AC-59 passes. |
| AC-60 | PASS for AC-1 to AC-47. AC-48 to AC-50 UNVERIFIABLE | Suite 72/72. The only edits to old tests are the two allowed ones (AC-24 per K3, AC-7). `git diff --stat 7de4b00 HEAD -- server test` shows no server change. Browser regression runs of the flow (story, follow-up, read-back, corrections, output, .ics step) work. AC-48 (demo video), AC-49 (live link, README says not deployed) and the public-GitHub part of AC-50 cannot be checked from the repo; the diff does not touch them. |
| AC-61 | PASS | "मेरी जानकारी / My details" on M-0; "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" on the output screen only with no details saved. Both open S4, which has 0 tracker elements. |
| AC-62 | PASS | Order name, address, mobile. Each prompt shown and spoken (stub log). Transcript shown. "छोड़ें / Skip" and "pata nahi" skip. Review lists the three fields with "नहीं दिया / Skipped", "फिर से बोलें / Speak again" each and "सेव करें / Save". All three skipped: Save disabled and a click writes nothing. |
| AC-63 | PASS | "98765 43210", "+91 98765 43210", "098765 43210", "+91-98765-43210" and "९८७६५ ४३२१०" all give 9876543210. "98765" speaks and shows the D-38 mobile message and asks again. |
| AC-64 | PASS | "मेरा नाम रमेश कुमार है" gives "रमेश कुमार"; "my name is Ramesh Kumar" gives "Ramesh Kumar"; one-word address "ghar" plays the D-7b message and asks again. |
| AC-65 | PASS | After Save and reload the review shows the values; localStorage `jawab.details` = `{"v":1,"name":"रमेश कुमार",...}`. A new run to output does not ask again and both texts contain the details. |
| AC-66 | PASS | Both texts end with a blank line then "भवदीय, / आवेदक: / नाम: / पता: / मोबाइल:" and "Yours faithfully, / Applicant: / Name: / Address: / Mobile:". Values are as saved, with the Devanagari name unchanged in English. With phone only, the name and address lines are absent. A 3000+ character address fails check 4 ("Ready to file: No", "Within 3000 characters" named). |
| AC-67 | PASS | Output without details, Add my details, Save, return to output: both texts contain the block, the "Saved" banner shows, and both copy buttons give the updated texts (clipboard stub equals the shown texts). With a 3000+ character address the status changes from Yes to No. The My RTIs entry is updated, with no second entry. |
| AC-68 | PASS | `speechSynthesis.speak` wrapped; full run with saved details including read-back and details capture: 14 utterances (prompts, read-back), none contains the name, address or mobile number. |
| AC-69 | PASS | No-key mode: no POST at all. LLM mode (stub Anthropic): two POSTs to /api/llm (story and follow-up), neither containing the block or any detail. No request in either mode contains the details. Server logs for both servers contain none of the details and no transcript. |
| AC-70 | PASS | "मेरी जानकारी मिटाएँ" becomes "पक्का मिटाएँ?", the second press removes `jawab.details` (null). After reload no details are shown and the next output has no block. The past-RTIs note is shown with saved details (and hidden when empty, as design 6A says). |
| AC-71 | PASS | With `setItem` throwing and with the `localStorage` getter throwing: Save shows the D-38 storage-failure message; the block is in both texts; copy, step 6 and a second run work. Details stay in use across "Start again" and are gone after a reload. |
| AC-72 | PASS | One entry added the first time the output screen shows, with only id, created, label_hi, label_en, public_authority, ministry_department, hi, en. Texts equal the shown texts. Adding details later updates the same entry (count stays 1). |
| AC-73 | PASS | "मेरे RTI (n) / My RTIs (n)" with n = 0, 1, 2. List: newest first, "DD-MM-YYYY · label_hi / label_en", authority, "अपील रिमाइंडर / Appeal reminder:" created + 30 days (15-12-2026 gives 14-01-2027; 29-11-2026 gives 29-12-2026). Empty message and browser-only line shown. |
| AC-74 | PASS | Tapping a row shows the saved texts. Copy puts exactly the saved text on the clipboard (stub). "वापस / Back" returns to the list. |
| AC-75 | PASS | "Delete this RTI" and "Delete all" each change to "पक्का मिटाएँ? / Confirm delete" and delete only on the second press. After a reload the entries are gone. |
| AC-76 | PASS | Entries survive reload. After "Start again", `jawab.rtis` and `jawab.details` are still present. |
| AC-77 | PASS | With localStorage throwing, the output screen shows the D-39 save-failure message; copy and the step-6 / .ics flow complete. |
| AC-78 | PASS | No request carried a saved entry's text (browser network log, stub bodies). `storage.js` has no fetch. |
| AC-79 | PASS | The main screen shows the D-40 line for D-38 and D-39. "saves nothing" and "कुछ भी सेव नहीं करता" appear in no file under public/ or in README.md (they remain only in docs/decisions.md, which is not served). |
| AC-80 | UNVERIFIABLE | README.md PASS: it names priority 2 and 3, `localStorage` only and "never on a server", the delete buttons and clearing site data, and that spoken details go through speech-to-text; it has no "saves nothing". The pitch deck's extracted text is not in the repo, so that clause cannot be checked. |
| AC-81 | PASS | The details screen shows the D-38 explanation line and the My RTIs list shows the D-39 line, in both capture and review (DOM text). |

Summary: PASS 31, FAIL 0, UNVERIFIABLE 1 (AC-80, deck clause), plus AC-48 to AC-50 inside AC-60.

### Design checks (design.md) and architecture
- Flows and states checked: M-0, M-REC, M-WORK, M-ASK, M-READ, M-MIC, M-I, M-WE, S2 (D-7d, D-7e), S3 (Yes, No, Not given, copy ok, copy failed, save failed), S4 (empty/capture, error messages, review, saved, confirm delete, all skipped, save failed), S5 (empty, list, confirm), S6 (entry, confirm). Layout order, 160 px hold button visible at 360x740, summary card, strip position and Back/confirm behaviour match design.md.
- architecture §17: keys `jawab.details` (`{v,name,address,phone}`) and `jawab.rtis` (`{v,entries}`) match what was observed in localStorage. No server file changed.

### Observations (not FAIL)
1. design.md 4.3A says the M-I explanation is the D-27 line and M-MIC keeps the interrupted screen's explanation. In M-I and M-MIC at step 1 the D-27 line is not shown, because the prompt area is hidden (matches the 4.3 table "prompt area replaced by an error card"). design.md contradicts itself here. Repro: open in a browser without speech recognition (M-I), or deny the mic on the first press (M-MIC). AC-53 does not name these states. Decision needed from the designer or main session.
2. "Newest first" in the My RTIs list is insertion order, not the created date. Same result in real use.
3. Built beyond the literal spec but listed in assumptions.md K2: `isAccept` now rejects an accept phrase followed by a negation (for example "बिल्कुल नहीं"). The product manager still has to add a D-2 note.
4. Real microphone, speech-to-text accuracy, the real Hindi voice and the real clipboard permission were not exercised (stubs only).

QA RESULT: ALL PASS (no FAIL; AC-80 deck clause and AC-48 to AC-50 inside AC-60 are UNVERIFIABLE and block /deploy until the main session resolves them)
