# QA report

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
