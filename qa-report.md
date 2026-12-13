# QA report

## 12 Dec final round (§3.11, AC-146 to AC-175, Appendix T): round 1 + round 2 (13 Dec), COMPLETE

Build: branch `spec/grievance-help`, HEAD 4e98e2e (last code commit 9d0df8e; 4e98e2e is assumptions only). Spec: §3.11, AC-146 to AC-175, Appendix T, lines marked "(12 Dec)", rulings R-1 and R-2. Round 1 stopped on Siddharth's usage-limit instruction. Round 2 (13 Dec, branch HEAD 086e3f2, which adds only assumptions.md ruling R-3 to the code of 9d0df8e) did the open items: (1) Claude-mode correction rows C1-C7 x 4 forms, (2) AC-49 in full, AC-143 row 07 and the 1280x800 comparison, (3) AC-169 problems 5 and 6b under ruling R-3. Round 2 results are marked (R2) below and replace the NOT YET CHECKED marks.

### Assumptions
- A1. Claude mode = the Vercel preview, with `/api/config` rewritten inside the browser to `{llm:true, stt:false, tts:false, wispr:false}` so input is typed and no Sarvam calls are made. The real `/api/config` is `{"wispr":false,"llm":true,"stt":true,"tts":true}` (curl). `/api/llm` is real Claude (no stub) on the preview.
- A2. No-key mode = `npm start` on http://localhost:3000, no keys (`/api/config` all false). Typed input stands for speech. Speech synthesis, recognition and clipboard are stubbed (see `lib.mjs`). Mic permission is granted with Chromium fake-device flags for the speak-tap check.
- A3. "Order block directly above the summary card" is read as design 12.7 says: one wrapper `#pf-help` holding order block then grievance block, directly above `#summary`.
- A4. R-2 applies: PF block cap 800 px (the AC-167 text says 400). R-1 applies ("from the Pune office" counts as an office).
- A6 (R2). R-3 applies: for problems 5 and 6b AC-169 is recorded as "could not reproduce (ruling R-3)", not as FAIL. Preview re-checked at the start of round 2: `/api/config` = `{"wispr":false,"llm":true,"stt":true,"tts":true}`; `app.js`, `engine/strings.js`, `dialogue.js`, `extract.js`, `template.js`, `authorities.js`, `styles.css` byte-identical (cmp) to `public/` at HEAD, so the preview still serves the latest code commit 9d0df8e. Claude-mode runs use the same in-browser `/api/config` rewrite as A1 (`stt:false, tts:false`) except the AC-10/AC-11 runs, which used the real config. A no-key server was started on :3000 for the 1280x800 measurements and stopped afterwards (pid 1308).
- A5. Sources of the checks: `git diff 0de8c52..HEAD`, spec lines 200-383 and 1170-1345, design section 12, assumptions.md. AC-1 to AC-143 are covered by `npm test` plus the spot checks below.
- No source or test file was edited. The extra git worktree `wt0` of round 1 is no longer registered (`git worktree list` shows only the main checkout; the folder is gone). Servers I started are stopped.

### Test suite
- `npm test` on HEAD: tests 186, pass 186, fail 0, cancelled 0, skipped 0 (duration about 20 s). The 26 final-round tests are in `test/final12.test.js` (AC-146 to AC-164, R-1, AC-167 AC-18).

### Preview and push (AC-170, partly)
- `git ls-remote origin main` = 0de8c52d8ea506bae545439a5c7e2a0ecf72f1fe (unchanged); `spec/grievance-help` = 4e98e2ead84b6ad62650df0dcef7782ea1f8843f. PASS: nothing pushed to main.
- Preview https://jawab-rti-voice-git-spec-grievance-help-sidprak.vercel.app: HTTP 200, no login, `/api/config` llm:true. Its served `app.js`, `engine/strings.js`, `dialogue.js`, `extract.js`, `template.js`, `authorities.js` and `styles.css` are byte-identical (cmp) to `public/` at HEAD; `app.js` contains the newest-code string "first character typed on the read-back" (commit 9d0df8e). `index.html` differs only by Vercel's injected feedback script. PASS: preview is live and current.
- AC-170 production part (explicit yes, before 5 pm IST Sun 13 Dec, then AC-49 and W-A on production): UNVERIFIABLE, pending Siddharth's yes. AC-49 on the preview (AC-10 to AC-30 in full): PASS (R2), see "AC-49 on the preview (R2)" below.

### AC-169: reproduction commits (fail on 0de8c52 / before the fix, pass now)
Method: worktree at each test commit (source equal to 0de8c52 plus earlier fixes), `node --test test/final12.test.js`. HEAD's test file cannot run on 0de8c52 itself: it fails at import (`BODY_NAMES` is not exported by `public/engine/authorities.js` there), so the whole file fails there.

| Problem | Reproduction | Result before the fix | After |
|---|---|---|---|
| 1 early stop | a5cd4e6 (src identical to 0de8c52) | not ok 1 AC-146 (pass 0 fail 1) | fix 4adea73, passes |
| 2 PF | d9cc0a6 | not ok AC-148, 149, 150 (x2), 151 (pass 3 fail 5) | fix 41b59fd, passes |
| 3 corrections | a76fa69 | not ok AC-152, AC-153 (pass 10 fail 2) | fix aa7a498, passes |
| 4 identifiers/facts | 77f1b47 | not ok AC-154 (x2), AC-155 (pass 12 fail 3) | fix 1fe5d35, passes |
| order block (AC-163) | 3bef4af | not ok AC-163 (pass 19 fail 1) | fix 7ab0dc7, passes |
| 5 Send button | none in repo | could not reproduce (ruling R-3): see below | no code change |
| 6a tracker | no committed test; my script `q/t5.mjs` on 0de8c52 (info path): after typing one character the tracker stays "Step 3 of 6" (DDCUUU) | reproduces | fix 9d0df8e; HEAD gives "Step 4 of 6" (DDDCUU) |
| 6b mic | none in repo | could not reproduce (ruling R-3): see below | no code change |
| 6c railway | test AC-161 added in the fix commit f8fd599; on 0de8c52 `department_options` appears 0 times in server/llm.js, dialogue.js, strings.js (HEAD: 5 and 8) | feature absent | passes |
| 6d office | test AC-162 added in the fix commit ac46018; my script `q/q6d.mjs` on 0de8c52: "office badlo, East Central Railway" at S2 gives the old Start-again message and department stays "Ministry of Railways" | reproduces | HEAD: department "East Central Railway", read-back |

- Problem 5 (AC-158): on 0de8c52 the `#type-send` top and left move 0.0 px when speech ends, for `onend`, watchdog and audio, on A/en and D/hi flows (script `q/ph1.mjs`; the old-build logs were not kept except the console output, the onend rows PASS, the watchdog/audio logs `q/ph1-old-b.log` PASS 12/12). `#hold-bar` height is 97 px in ready and speaking, `#hold` 80 px, on both builds (`q/ph3.mjs`). No commit changes styles.css or the speak bar. The original 48 px movement does not reproduce in headless Chromium here.
- Problem 6b (AC-159): on 0de8c52 the speak button is fully inside 375x667 and the hit test passes for all 8 combinations and 8 more tap orders (`q/ph2.mjs`, `q/ph8.mjs`). Same: no code change, not reproduced.
- AC-169 result (R2): problems 5 and 6b: "could not reproduce (ruling R-3)" (assumptions.md R-3: both found not reproducible by QA and the developer on 0de8c52 and on the final code; no code change under CLAUDE.md rule 5; the AC-158 and AC-159 tests stay). Recorded as not reproducible, not as PASS and not as FAIL. PASS for problems 1, 2, 3, 4, 6a, 6c, 6d and the order block. `npm test` part: PASS (186/186, round 1; no source or test changed since).

### Appendix T, no-key mode (localhost:3000), results
Scripts are in `/tmp/claude-0/s/628332768041/scratchpad/q/` (`lib.mjs` helpers; `rows1.mjs` W-A; `rows2.mjs` S1, W-A-corr, AC-153; `rows3.mjs` C rows; `rows4.mjs` early stop; `rows5.mjs` P rows and N-1; `rows6.mjs` W-C, C8, AC-162, AC-107; `rows7.mjs` tracker and .ics; `rows8.mjs`, `t6.mjs` AC-154; `t2.mjs` file-today line; `ph4.mjs` W-D at 375x667). Run: `cd q; BASE=http://localhost:3000 node rowsN.mjs`.

| Row | Mode: no-key | Evidence |
|---|---|---|
| W-A | PASS | only follow-up asks the claim ID; read-back next. EN has "(application/claim number: PUPUN00123450000098765)", "for Rs 48000", "(EPFO office: Pune)", "My UAN is 100234567890." (UAN string occurs once), "It was rejected 2 times."; no "not been decided"; R1-R4 in EN and HI; HI has "आवेदन/दावा संख्या: PUPUN...", "₹48000", "(EPFO दफ़्तर: Pune)", "मेरा UAN 100234567890 है।", "यह दावा 2 बार खारिज किया गया।". Order block shown; grievance text has the facts. |
| W-A-corr | PASS | After 1: "My UAN is 100234567890.", no claim-number part, "It was rejected 2 times.", R1-R4, no D-7h. After 2: no D-7h, text unchanged. After 3: "(application/claim number: PUPUN00123450000098765)". |
| S1 | PASS | no follow-up; claim 100234567890, no UAN, pending, Pune, Rs 48000, March 2025. |
| W-B hi, en | PASS | S2 at once with D-7e and D-58 line, no draft, 0 `/api/llm` requests |
| W-C hi, en | PASS | department prompt, "East Central Railway", no "/" or " or "; Change the office to "Northern Railway": same questions, no Start again, output texts and authority use it. (Hindi chosen: my first regex flagged the Hindi prompt text; judged by eye and by the output check, PASS.) |
| W-D (375x667, Hindi) | PASS | prompts: year, passport file number, Passport Seva Kendra. EN order: "January 2026" < "Details to identify my application: Passport Seva Kendra: Lucknow." < "Police verification has been completed." < "It has not been decided yet."; HI has "पुलिस वेरिफिकेशन पूरा हो चुका है।"; number row "Don't have one". AC-158 Send moves 0.0 px at three points; AC-159 mic inside viewport, hit-test ok. |
| P1-1, P1-2, P1-3 | PASS | each gives S2 with D-7e + D-58 line, 0 `/api/llm`, no draft |
| P1-N | PASS | not stopped: department prompt shown |
| P2-1 | PASS | no follow-up; all 8 contains (Form 19, 10 June 2025, UPNOI..., Rs 120000, Noida, UAN, 3 times, R1) |
| P2-2 | PASS | only follow-up is the claim number; button leads to read-back; all contains; claim ID under "Not given" |
| P2-3 | PASS | only follow-up asks the claim number; "for Rs 50000", UAN, "has not been decided yet", D-1 questions, no office in EN; HI "₹50000", "(EPFO दफ़्तर: लखनऊ)". EN and grievance have no Devanagari |
| P4-1, P4-2, P4-3 | PASS | exact contains met; P4-1 only the file-number prompt, "Don't have one" |
| N-1 | PASS | EE123456789IN, 3 November 2026, D-1 questions; no order or grievance block, file-today line shown |
| C1-C7 x EN/HL/HD/HI (28) | PASS | each: no D-7h, read-back, expected result (UAN sentence; claim number removed and claim ID under "Not given"; "It was rejected." + R1-R4; "for Rs 52000"; "15 April 2025"; "My UAN is 100234567891."). C4 HD, HI: HI has "(EPFO दफ़्तर: नासिक)", EN/grievance no Devanagari, left-out message names "EPFO दफ़्तर / EPFO office", failed-checks empty |
| C8 (EN, HL, HD, HI; English chosen) | PASS | "East Central Railway", same questions, no Start again. HD/HI: prompt shown, then typed. Hindi-chosen C8 is covered by the unit test only |
| S2 | PASS | "Ministry of Railways" at read-back |

### Appendix T, Claude mode (preview), results so far
Scripts and log: `q/claude-a.log`, `q/claude-b.log` (rows1, rows2, rows4, rows5, c2, rows6c, ph4). Run: `cd q; BASE=<preview URL> MODE=claude node rowsN.mjs`.

| Row | Claude mode | Evidence |
|---|---|---|
| W-A | PASS | same contains as no-key; the follow-up wording is Claude's ("claim or application number"), only the claim number is asked. My regex expected "claim ID" and flagged it; judged PASS |
| W-A-corr, S1, AC-153 | PASS | same results as no-key |
| W-B hi/en, P1-1, P1-2, P1-3 | PASS | S2 at once, 0 `/api/llm` requests after the story |
| P1-N | PASS | D-71 confirm "Is this the right office? All India Institute of Medical Sciences, New Delhi" (my regex flagged it; judged PASS) |
| W-C hi, en | PASS | real Claude gave options [Northern Railway, East Central Railway, Ministry of Railways]; prompt "Which office is right?"; tapped East Central; Change the office to Northern Railway: same questions, output uses it. The two Hindi "FAIL" lines in the log are my regex reading the Hindi draft; the output check passed |
| S2, C8 EN/HL/HD/HI | PASS | all four give East Central Railway, same questions, no Start again |
| P2-1, P2-2 | PASS | all contains |
| P2-3 | PASS | all contains; the follow-up is worded by Claude in Hindi and asks only the claim number (my regex flagged it) |
| P4-1, P4-2 | PASS | exact contains |
| P4-3 | PASS with note | outputs contain "Assessment year: 2025-26" and "I have e-verified the return." and HI "मैंने रिटर्न ई-वेरिफाई कर दिया है।". But the flow differs from the row: Claude first asked for the return DATE (twice), no separate assessment-year prompt was seen, and the story's "जुलाई 2025" is not in the text ("I applied for an income tax refund."). Script `q/c1.mjs`. The row's step order is not what happens in Claude mode |
| N-1 | PASS | text and no order/grievance block |
| W-D (375x667) | PASS | AC-158 0.0 px at three points; AC-159 ok; texts and order as no-key. In this run 2 `/api/llm` calls were made, as expected (not stopped) |
| C1-C7 x EN/HL/HD/HI (28 cells) (R2) | PASS 28/28 | Script `q/c-claude.mjs`, log `q/claude-c.log` (`FORM=<EN, HL, HD or HI> BASE=<preview> MODE=claude node c-claude.mjs`). Per form two browser sessions on the preview: session A = S1 story, then C2, C3, C4, C5, C6, C7 chained on the read-back, then accept; session B = S1 story, then C1, accept. Each of the 28 cells: no D-7h message, still on the read-back, expected result in the draft (C1 "My UAN is 100234567890." and no claim-number part; C2 no claim-number part; C3 "It was rejected.", R1-R4, no "rejected 2", no "not been decided"; C4 EN/HL "(EPFO office: Nashik)", HD/HI draft without Pune; C5 "for Rs 52000"; C6 "15 April 2025"; C7 "My UAN is 100234567891."). After accept: C2 claim ID under "Not given"; C4 EN/HL "(EPFO office: Nashik)"; C4 HD and HI: Hindi text has "(EPFO दफ़्तर: नासिक)", English and grievance texts have no Devanagari letter, left-out message names "EPFO office" (AC-156 in Claude mode); C1 output "My UAN is 100234567890.". All 28 corrections were handled by the rules before any Claude call: `/api/llm` requests were 1 per session (the story) and 0 per correction, 8 Claude calls in all. |
| AC-160 tracker (stuck path) | PASS | typed character -> Step 4; accept -> segments DDDDCU; .ics -> Step 6 all ticked (`q/c2.mjs`) |

Not run from base state: C2 to C7 ran chained after C2 in session A (state accumulates: no claim number, then rejected, Nashik, Rs 52000, 15 April 2025, UAN), not each from S1. Cells skipped: none (the EN run was printed to the terminal, not to the log: 7 of 7 PASS; `claude-c.log` holds HL, HD, HI: 21 of 21 PASS, 0 FAIL). Reason this is enough: `/api/llm` was never called for a correction, so a correction cell cannot differ by prior state except through the rule engine, which no-key round 1 already ran from base state for all 28 cells (PASS). C1 needs the claim number to still be there, so it ran in its own session.

AC-168 (R2): no-key all rows PASS; Claude mode all rows PASS including C1-C7 x 4 forms. W-D at 375x667, W-B and W-C in Hindi and English are in the tables above. Overall AC-168: PASS.

### Criteria
| AC | Status | Evidence |
|---|---|---|
| 146 | PASS | W-B hi/en, P1-1, P1-2, P1-3, both modes: S2 + D-58 line at once, no draft, 0 `/api/llm` after the story (page request count); unit test AC-146 |
| 147 | PASS | P1-N, W-D, P4-2 not stopped in both modes; unit test AC-147 (each body name, each exception). AC-112 itself: covered by `npm test` only |
| 148 | PASS | W-A both modes |
| 149 | PASS | P2-1, P2-2, P2-3 both modes |
| 150 | PASS | unit tests (all bullets); browser: P2-1 "rejected 3 times", P2-2 "2 times" |
| 151 | PASS (no-key and unit test) | AC-151 test passes in both modes (stub). Browser: not run for the "Rejected"/"Don't know" buttons. Treat the button part as covered by the unit test only |
| 152 | PASS | 28/28 no-key cells (round 1) and 28/28 Claude-mode cells on the preview (R2, see the Claude table) |
| 153 | PASS | W-A-corr and the UAN-not-12-digits D-7h case in both modes |
| 154 | PASS | W-D, P4-1, P4-2, P4-3 (both modes, P4-3 with the note); Yes+number: no identifier prompt (W-A, P2-1); passport Yes + "pata nahi": the usual number prompt "Please tell me your passport file number." then the Passport Seva Kendra identifier prompt, the identifier file-number prompt ("Your receipt shows...") not shown; the button on each identifier prompt, not repeated (pf No: UAN, office); ESI after three "kuch nahi" rounds still asks employer; Aadhaar: only the centre prompt (`rows8.mjs`, `t6.mjs`, no-key) |
| 155 | PASS | unit test AC-155 passes; text order seen in W-D |
| 156 | PASS | P2-3 (both modes), C4 HD/HI no-key (round 1); C4 HD and HI in Claude mode (R2): Hindi has "(EPFO दफ़्तर: नासिक)", English and grievance texts no Devanagari, left-out message names "EPFO office" |
| 157 | PASS | unit tests; browser stub on localhost: `/api/llm` returning 502 and a 16.5 s delay both complete the flow and equal the no-key W-A text (`rows10.mjs`; the 16 s case took 45.7 s total, up to 15 s per call). Note on engine tests/stub, as instructed; the preview was not broken |
| 158 | PASS | 375x667: Send top/left move 0.0 px for onend, watchdog (5 to 7 s) and audio, on main screen after setup, follow-up and read-back, flows A/en and D/hi (`ph1.mjs`), and in W-D; both modes' W-D. Also 0.0 px on 0de8c52 (see AC-169) |
| 159 | PASS | 375x667, both paths, hi and en, with and without saved details + 1 My RTIs entry: 8/8, plus 8/8 other tap orders; hold top/bottom inside viewport, hit-test = button (`ph2.mjs`, `ph8.mjs`). Same on 0de8c52. Claude-mode run only in W-D |
| 160 | PASS | both paths no-key: typed char -> Step 4 (DDDCUU); speak tap -> Step 4 (with fake mic); accept by button, typed "yes", typed "theek hai" -> DDDDCU, Step 5; .ics -> "Step 6 of 6: Reminder"/"चरण 6 / 6: रिमाइंडर", DDDDDD, next line "Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder."; Claude stuck path too |
| 161 | PASS | localhost with browser-stubbed `/api/llm` (`rows9.mjs`): options prompt + 3 buttons, no "/" in option names; tap and typed "east central", "second", "doosra", "दूसरा" give "East Central Railway"; "/" suggestion with no options gives D-60 prompt; one suggestion gives D-71. Preview real Claude: options shown, no "/" or " or " in any screen I read (W-C, S2). The full-screen scan for "/" on every screen was not done |
| 162 | PASS | both modes: button shown on info read-back only (not on stuck); S2 -> tap -> "East Central Railway"; output texts, authority and .ics path use the new department (text and authority checked; `.ics` and My RTIs content not checked); C8 rows; "nagar nigam Lucknow" -> S2; "pata nahi" -> unchanged; "number badlo" -> the §3.11.6 message word for word |
| 163 | PASS | W-A output both modes: wrapper above summary; order block word for word in EN and HI; no N (research.md records none); file-today line hidden (checked on the element, `t2.mjs`); AC-30 .ics: one VEVENT, VALARM, first-appeal summary, DTSTART date, both paths (`rows7.mjs`). Hindi-chosen order block seen in the 375 px screenshot |
| 164 | PASS | W-A output: grievance block below order block; fold-gr has no `open` on first show; copy button visible, clipboard equals the template text exactly; every character in the D-48 set; portal "EPFiGMS (EPF i-Grievance Management System) https://epfigms.gov.in" and the "not checked" line in EN and HI match research.md section 8; limit 4000 recorded, unit test at the maximum lengths passes. "Fold closed each time S3 is shown" after Start again: not re-run in browser (code resets `fold-gr`, app.js diff) |
| 165 | N/A | item 5 not cut |
| 166 | PASS | N-1 and AC-107 outputs (no-key), info story C output, N-1 Claude: no order or grievance block, file-today shown |
| 167 | PASS (R2: row 07 and 1280x800 now checked) | `npm test` 186/186. Browser spot checks at 375x812 (`ph6.mjs`, `ph7.mjs`): 01 main <= 2945 ok; 02 <= 2806 ok; 04 Run P1 read-back <= 3250 ok (UAN and office prompts shown, both "I don't have this"); 06 <= 1650 ok; 09 <= 812 ok; 10 <= 2461 ok; 11 <= 1550 ok; 12 <= 2750 ok; 14 state matter <= 1200 ok; read-back buttons end at 547.7 and 638.1 px, bar top 715 px; Run P1 output 3801 px (limit 3400 + blocks 738.7 = 4139); Run P2 output <= 3300, folds closed. R2: see "AC-143 row 07 and 1280x800 (R2)" below, both PASS |
| 167 block height (R-2) | PASS under R-2; exceeds the spec text | order+grievance wrapper, fold closed, 375 px: Hindi 735.5 px (order 306 + grievance 413.5), English 738.7 px (306 + 416.8). Cap 800 per R-2 (the AC-167 text says 400, which it exceeds by about 335 px). Screenshots `q/pf-blocks-hi.png`, `q/pf-blocks-en.png` |
| 168 | PASS (R2) | no-key and Claude-mode tables above; Claude C1-C7 x 4 forms 28/28 PASS |
| 169 | PASS for problems 1-4, 6a, 6c, 6d and `npm test`; problems 5 and 6b: could not reproduce (ruling R-3) | see the AC-169 table; R-3 items are not marked FAIL |
| 170 | PASS (preview: current code, passes AC-49 (R2) and the Claude-mode half of AC-168 (R2), nothing pushed to main); production part UNVERIFIABLE, pending Siddharth's yes | see above and below |
| 171 | PASS | README.md: line 7 positioning; "PF: what to do first" describes the order block, complaint text and copy button, says the portal details and N are unverified and N is left out; "State and city bodies" section; no sentence says the PF draft leaves out office or amount (grep); line 87 "No user tests have been run yet."; AC-45 items: `docker compose up` (line 25), Wispr dictation statement (line 91), no-key mode, live link (line 81, the production URL); AC-80: no "saves nothing" in README or deck text. The live link in README is the production URL, which does not yet serve this round |
| 172 | PASS | docs/deck/deck.html (40,136 bytes) and Jawab-pitch-deck.pdf (254,312 bytes, 20 pages, 960 x 540 pt, under 30 pages and 10 MB). `pdftotext` returns text; contains "Market size" (p9), "Competition and moat" (p10), "BUSINESS MODEL / Business model" (p11), "Risks" (p14); positioning sentence on p1. All 20 pages rendered at 100 dpi and looked at: no clipped text. Minor: slide 2 small box "Devanagari, quotes, rupee sign" touches the box edges |
| 173 | PASS | p11: "RTI drafting is free for citizens."; "PF resolution pack" flat fee per case, "Hypothesis: no price is set yet"; consultants' percentage (2-3%, Rs 5,000-10,000, 20-30%) marked "unverified: a consultancy's blog, search snippet only"; B2B plan for CSCs, NGOs and legal-aid desks; "No payments in the app." |
| 174 | PASS | every figure has a source or "unverified" (EPFiGMS 16,01,202, 1,74,328 and 98% marked unverified); "1.86 lakh", "796" and "174 lakh" absent; "57%" appears only as the rural share of internet users with its source (not the language-preference figure); exact "No user test has run yet." on p17; p11 says "No user test has run yet, so none of this is tested."; no user quote or testimonial; competition slide names PF consultants, agents and cyber cafes, EPFO grievance portal and RTI Online, with sources or "unverified" |
| 175 | PASS | p14 lists the five risks with the mitigations as AC-175 words them |

### AC-49 on the preview (R2): AC-10 to AC-30
Preview https://jawab-rti-voice-git-spec-grievance-help-sidprak.vercel.app, Chromium, scripts `q/ac49.mjs`, `ac49b.mjs`, `ac49c.mjs`, `ac49d.mjs`, `ac49e.mjs`. AC-10 and AC-11 used the real config (stt, tts, llm true; real Sarvam STT) with Chromium's fake mic fed from a WAV made by the preview's own `/api/speak` (so the "speech" is synthetic, not a live person's voice). Other rows: typed input, Claude mode (A1 rewrite). In `ac49d.mjs` two lines reported FAIL because of my script (an exact-match on the request name "transcribe" instead of "transcribe?lang=en-IN", and reading steps while the fold was closed); `ac49e.mjs` fixed both and is the result used here. In `ac49.mjs` AC-13, AC-18 and AC-28 and AC-30 first reported FAIL for script reasons (English was chosen, so prompts are spoken with the English voice; my step regex; folded .ics lines); each was re-run below.

| AC | Status | Evidence |
|---|---|---|
| AC-1 / 6 / 7 / 8 | PASS | HTTPS, no login, title "Jawab", main screen with hold button, language and path choices; "not legal advice" line and privacy line present; no "key not set" |
| 10 | PASS | tap 1: state listening; tap 2: working; one `transcribe?lang=en-IN` request; transcript shown: "Mera PF ka paisa March se atka hai. Do baar office gaya, koi jawab nahi. Mera PF ka paisa." (audio was synthetic speech, see above; a real voice on a phone was not tried) |
| 11 | PASS | tap to start, no second tap: recording left `listening` after 120 s (checked within 119 to 125 s) |
| 12 | PASS | story "Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi", "Yes": first prompt asks the claim number and the date, no office or department |
| 13 | PASS | Hindi chosen: every follow-up prompt shows Devanagari, utterances have lang hi-IN. With English chosen the English line is spoken with en-IN (D-54 behaviour, not a failure) |
| 14 | PASS | claim number given in the story is not asked again. Note: "March 2025 se atka hai" is "stuck since", not an application date, so the application date is asked (3 of 3 runs in Claude mode; the same prompt appears in no-key mode) |
| 15 | PASS | Hindi chosen, "pata nahi" answers: read-back after at most three prompts, no fourth; output lists "Not given" |
| 16 | PASS | "pata nahi": the fact is not asked again; listed under "Not given: date applied" |
| 17 | PASS | "meri pension ruki hui hai": prompt "Which pension: PF (EPS) pension, central government service pension, or NPS?" with three buttons. The one-word story "pension" alone gives the D-7b message (under 2 words, AC-32), not AC-17 |
| 18 | PASS | read-back shows the draft; spoken lines include the authority and each question (Hindi chosen: Devanagari, with EPFO; English chosen: English) |
| 19 | PASS | "theek hai" goes to the output screen |
| 20 | PASS | "number badlo, number hai 12345": 12345 in the draft, read back, no D-7h |
| 21 | PASS | "sawal do hatao" removes Q2 and renumbers; repeated until one question was left: the next request left the draft unchanged (refused) |
| 22 | PASS | two nonsense replies: draft unchanged, D-7h message after the first, edit note shown only after the second |
| 23 | PASS | Hindi and English texts shown; each copy button put exactly its own text on the clipboard |
| 24 | PASS | no name, address, phone or signature block (no details saved) |
| 25 | PASS | no `{` `}`; given facts in the text (12345); a fact not given is left out (date under Not given) |
| 26 | PASS | "Employees Provident Fund Organisation", "Ministry of Labour & Employment" |
| 27 | PASS | Rs 10 and the BPL line |
| 28 | PASS | eight steps, the D-48 English wording and order, rendered on the preview |
| 29 | PASS | "Ready to file: Yes" with no failed checks (a case with a missing date still passes the six checks) |
| 30 | PASS (file); calendar import not done | `/api/reminder.ics?case=pf` on the preview: one VEVENT, DTSTART;VALUE=DATE 20270112 (13 Dec 2026 IST + 30 days), all-day (DTEND 20270113), VALARM at 03:30Z = 09:00 IST, SUMMARY "RTI: पहली अपील का रिमाइंडर / RTI: first appeal reminder", DESCRIPTION names "Employees Provident Fund Organisation, Ministry of Labour & Employment" and the D-3 text; download via the button also worked. Import into Google or Apple Calendar was not tried (no calendar app here); the file is valid by inspection |

### AC-143 row 07 and 1280x800 (R2)
- Row 07 (My details, review, three fields: Ravi Kumar, 12 MG Road, Pune, 9876543210) at 375x812: scrollHeight 1455, limit 1455: PASS (`q/d7.mjs`).
- 1280x800, HEAD vs the ded5d33 baseline, scrollHeight (`q/d8.mjs`, no-key server). Commit ded5d33 is not in this repository's history (`git cat-file` fails), so the baseline numbers are those measured on ded5d33 in the 30 Nov D-70 QA run (and docs/screens/README.md for 14: 1225). New / old: 01 2245/2529, 02 2242/2384, 03 1707/2421 (my screen 03 is the first prompt after the story, which may not be the exact department-buttons screen of the README), 04 2480/2645, 05 3471/5444, 06 1401/1514, 07 1372/1372, 08 3485/5803, 09 800/800, 10 1993/2068, 11 1097/1393, 12 2282/2459, 13 2660/4870, 14 938/1225. None taller: PASS. Row 07 is equal, as the limit allows.

### Measured numbers
- Tests 186/186. PF blocks 735.5 px (hi) and 738.7 px (en) at 375 wide. Send button movement 0.0 px (24 measurements). Speak bar 97 px, button 80 px in all states. Run P1 output 3801 px, Run P1 read-back at most 3250 px. Claude call latency about 2.8 s for the story call.

### Observations (not FAIL)
1. AC-167's text still says 400 px for the PF blocks; R-2 sets 800. The text of spec.md was not amended.
2. Worst-case fallback latency is about 15 s per step when the LLM does not answer (45.7 s for a three-call flow).
3. P4-3 in Claude mode: the story's "July 2025" is lost and a date prompt precedes the identifier prompt (see row).
4. Deck slide 18 still lists "Regional office routing" as a later idea; HANDOFF.md records Siddharth calling that "not an actual use case", and §3.11 lists it as out of scope.
5. The README live link is the production URL, which still serves 0de8c52's build.
6. Real microphone, real TTS and real fonts on a phone were not exercised, which is the likely reason problems 5 and 6b did not reproduce.

### Not checked (outside round 2's scope; no criterion depends on them as stated in the rows above)
- AC-151 "Rejected" and "Don't know" button taps in a browser (unit test only); AC-137/AC-141 in Claude mode; the full-screen scan for "/" in AC-161 on every screen; "fold closed each time S3 is shown" after Start again (code reads only); real microphone and real TTS on a phone (see observation 6, and ruling R-3).
- Production (AC-170 second half): UNVERIFIABLE until Siddharth's yes.

### Round 2 additions to Observations
7. Claude mode asks for the application date when the story says only "stuck since March 2025" (3 of 3 runs, also in no-key mode); not a failure.
8. Claude-mode usage in round 2: 8 story calls for the 28 correction cells (0 for the corrections themselves), about 11 more `/api/llm` calls for AC-49, 2 `/api/speak` and 4 Sarvam STT calls.

### Final result per item (R2)
- PASS: AC-146 to AC-164, AC-166, AC-167 (incl. R-2 block height, row 07, 1280x800), AC-168 (incl. Claude C1-C7 x 4), AC-169 (problems 1-4, 6a, 6c, 6d, tests), AC-170 preview half, AC-171 to AC-175, AC-49 (AC-10 to AC-30) on the preview. AC-165 N/A.
- UNVERIFIABLE: AC-170 production part (pending Siddharth's yes).
- Could not reproduce (ruling R-3, not FAIL): AC-169 problems 5 (Send button) and 6b (mic on phone).

QA RESULT: ALL PASS (except the AC-170 production part, UNVERIFIABLE pending Siddharth's yes, and the two R-3 items: AC-169 problems 5 and 6b "could not reproduce (ruling R-3)")

## 30 Nov night: D-71/D-72

Build: branch `build/jawab`, commits 574c167 and e3c8202. Spec: `docs/decisions.md` D-71 and D-72.

### Assumptions
- No built-in browser tools were available. I used headless Chrome over CDP (scripts in `/private/tmp/claude-501/qa/d71b.mjs`, `d71c.mjs`), with speech stubbed as in earlier runs. Every walk was typed. Each browser profile was temporary and `localStorage` was cleared at the start, so none remains.
- Real mode: the server already running on http://localhost:3000. No-key mode: `PORT=3099 node server/index.js` (the shell has no Anthropic key), stopped afterwards (port 3099 now refuses connections).
- The information story was: "I want to know how many sanctioned posts of teachers are vacant in Kendriya Vidyalayas across India in 2025", English language, no number. The suggestion text comes from the live LLM and varied between runs (see (e)).
- No source or test file was edited.

### Test suite
`cd /Users/siddharthprakash/Desktop/RTI && npm test` gives `tests 158, pass 158, fail 0, cancelled 0, skipped 0` (about 21 s).

### Results
| Check | Result | Evidence |
|---|---|---|
| (a) Suggestion shown, D-71 wording, two buttons | PASS | Prompt: "Is this the right office? Ministry of Education, Department of School Education and Literacy (Kendriya Vidyalaya Sangathan) / क्या यह सही दफ़्तर है? <same>". Buttons: "Yes, this one / हाँ, यही" and "No, I'll name it / नहीं, दूसरा बताऊँगा". No department prompt shown. |
| (a) Accept by button, read-back, output with department | PASS | After "Yes, this one": "I understood: you are asking Ministry of Education, Department of School Education and Literacy (Kendriya Vidyalaya Sangathan) for information." Then "Looks right" gives s3 with "Department (as you said it): <suggestion>. Jawab has not checked this name on RTI Online." (D-63 note unchanged). English text: "To, The Central Public Information Officer, <suggestion> ...". My RTIs entry saved with `public_authority` = the suggestion. |
| (a) English text has only RTI Online characters | PASS | Characters outside `A-Za-z0-9 , . - _ ( ) / @ : & ? \ %` and newline: none (`BAD []`) on the accepted-suggestion text. The typed-office text (d) is plain ASCII too. |
| (b) "No, I'll name it" gives today's department prompt | PASS | Prompt: "Which central government department or office should give this information? / यह जानकारी केंद्र सरकार के किस विभाग या दफ़्तर से चाहिए?". No buttons. |
| (c) Typed "nahi" at the confirm | PASS | Same department prompt as (b); no read-back, so "nahi" was not stored as a department. Typed "नहीं।" also gave the department prompt (not stored). Note: typing "NO." at the department prompt afterwards is stored as the department ("you are asking NO. for information"). That is today's behaviour for a typed answer at the department prompt and is outside D-72 item 2. |
| (d) Typed other office name at the confirm | PASS | Typed "Ministry of Education": read-back "you are asking Ministry of Education for information"; English text addressed to "Ministry of Education", not the suggestion. |
| (d2) Typed accept word at the confirm ("yes") | PASS | Read-back uses the suggestion ("Ministry of Education, Department of School Education and Literacy"). The LLM suggestion differed from the run in (a), which is expected. |
| (e) Stuck path unchanged | PASS | Stuck story ("My pension has been stuck since March...") gave the usual date question; no confirm prompt, no suggestion buttons. One quick run only. |
| No-key server, information path | PASS | After the information text: department prompt "Which central government department or office should give this information?", no buttons, no confirm. |
| D-72 item 4 double tap | PASS (partial evidence) | Two synchronous `click()` calls on "Yes, this one": one read-back, one "Looks right" button, read-back spoken once. Not a real double tap by a finger; same-tick clicks only. |
| D-72 item 1 (confirm prompt not counted in the three-prompt budget) and item 3 | UNVERIFIABLE | Not walked in the browser (task did not ask for it); `test/suggest.test.js` is part of the 158 passing tests but I did not read it for these two items. |
| Cut rule, D-1 | PASS | The LLM wrote no RTI text; the department appears only where a typed department would go, after the button or accept word. |

### Unrequested items
None seen. `git status` also shows `docs/deck/*` and `review.md` modified; these are not from this build and I did not touch them.

QA RESULT: ALL PASS

## 30 Nov evening: D-70

Build: branch `build/jawab`, commits 1f93eb8..f91cfee. Spec: AC-131 to AC-145 and D-70. Ruling applied: AC-132's prompt top of -0.23 px (sub-pixel from `scrollIntoView`) counts as PASS; the same value showed on every `scrollIntoView` screen (-0.03 to -0.23).

### Assumptions
- The built-in browser tools (`mcp__Claude_Browser__*`) were not available to me. I used headless Chrome driven over CDP (scripts in `/private/tmp/claude-501/qa/d70*.mjs`), with `speechSynthesis` and speech recognition stubbed as in the 30 Nov run. Every browser profile was temporary, so no localStorage remains. Viewport was set per page (375x812, 360x740, 1280x800) and the pages were closed.
- Walks were typed, on a no-key server (`env -i PORT=3199 node server/index.js`, stopped afterwards). The same state-matter walk also ran on :3000 (real mode) with the same result. For AC-144 and the desktop comparison, commit ded5d33 was served from a temporary git worktree on :3198 (worktree removed afterwards).
- Headless Chrome has no on-screen keyboard. AC-101 was checked with a real mouse click (CDP `Input.dispatchMouseEvent`) into the type box; this tests the app's focus handler (`showPromptAboveBox`), not a real soft keyboard.
- No source or test file was edited.

### Test suite
`cd /Users/siddharthprakash/Desktop/RTI && npm test` gives `tests 149, pass 149, fail 0, cancelled 0, skipped 0` (about 21 s).

### Results
| AC | Result | Evidence |
|---|---|---|
| AC-131 | PASS | 375: buttons 1 and 2 top 236.55 / 236.55; button 3 top 373.33 > button 1 bottom 365.33. Heights 129 to 158 (all >= 48); group 516.7 px (<= 600). DOM order prompt, case buttons, don't-have, transcript true. Labels unchanged (8 labels as AC-103). "I don't remember the date" below the group, 343 px wide (full). 360: widths 160 each, `scrollWidth <= clientWidth` for all 8, page horizontal overflow 0, no element wider than the viewport. The three-pension and two-case (D-7g) prompts were not walked; they use the same `#case-buttons` grid rule (`public/styles.css`). On the EPFO follow-up only the date button was shown. |
| AC-132 | PASS | 375x812: prompt top -0.23 (ruled PASS), bar top 715; buttons 1 and 2 bottom 365.3; buttons 3 and 4 top 373.3 (< 715). Scroll height 2127 (<= 2450). |
| AC-133 | PASS (with one gap) | Bar 97 px high at 375x812 in ready, listening and speaking (<= 128), bar bottom 812. Hold button 80x80 in the bar and in the setup state (in the page). Label left 177.4 > button right 161.4. Words unchanged (ready, listening and speaking labels read back). The working state was too short-lived to capture (not measured). Details capture: bar 97, hold 80x80. |
| AC-134 | PASS | Scrolled to the bottom: gap from last content bottom to bar top is 46.9 px (main) and 47.4 px (details capture); the read-back screen was not measured for this gap. AC-101 at 360x740: see the AC-101 row. |
| AC-135 | PASS | `#notices-fold-s1` (follow-up and read-back) and `#notices-fold-s2` (state-matter no-draft) are `<details>`, `open` false on first appearance, summary text "Legal notice and privacy / कानूनी सूचना और निजता" (English first). Tap showed both lines word for word (privacy variant in force), second tap hid them. Closed again after Start again (`[false,false]`). Spoken lines are identical to ded5d33. D-7d and the D-60 no-department screens were not reached by a typed walk (gibberish stayed on the story screen after 4 tries); they share the `notices-fold-s2` element with the state-matter screen. |
| AC-136 | PASS | Main screen after setup: `#s1-notices` visible, fold hidden, no summary shown. Output screen: legal line visible (`[true]`). |
| AC-137 | PASS | DOM order prompt, Looks right, Start again, transcript, questions header, draft true. As the read-back appears (no manual scroll): 375x812 accept 425.5 to 499.9, Start again 515.9 to 590.3, bar top 715. P2: accept 262 to 337, Start again 353 to 427. 360x740: 425.3 to 499.7 and 515.7 to 590.1 vs bar top 643. Draft visible without a tap. |
| AC-138 | PASS | Order: pasteEnglishLine, copy-en, copy-en-msg, fold-en. Fold closed; `text-en` hidden while closed; `copy-en` visible. Stubbed clipboard received a string equal to the English text card (1021 chars) with the fold closed. Summary "See the English text / अंग्रेज़ी टेक्स्ट देखें". |
| AC-139 | PASS | After the English group: hindiPostLine (visible), then fold-hi holding `text-hi` and `copy-hi` (both hidden while closed, visible once opened). Copy with fold open put exactly the Hindi text on the clipboard. |
| AC-140 | PASS | Order on P1 and P2: fee and BPL, fold-steps, fileToday, ics, legal, Start again. Fold holds keepReady directly above `#steps` (8 items); closed by default. |
| AC-141 | PASS | All three folds `open` false on every output display, including after "Add my details" then Save (folds were opened first, and were false on return). Heights: Run P1 3069 (<= 3400), Run P2 2842 (<= 3300). |
| AC-142 | PASS (see note) | Native `<details>/<summary>`. Summary height 54.4 (>= 48). Real Enter and Space key events: open, close, open, close. Marker present (`▶` closed, `▼` open via CSS, 16 px). With English chosen: English first, 18 px vs Hindi 16 px. 360x740 with folds open: horizontal overflow 0, nothing wider than the viewport, no button, summary or textarea under 44 px high or wide. Note: AC-57 contrast of the summary text was not measured. |
| AC-143 | PASS | 375x812 (limit): 01 2622 (2945); 02 2664 (2806); 04 3059 (3250); 06 1539 (1650); 07 1455 (1455); 09 812 (812); 10 2319 (2461); 11 1405 (1550); 12 2634 (2750); 14 1021 (1200; state-matter screen run separately, 1021). Desktop 1280x800, new vs ded5d33: 01 2245/2529, 02 2242/2384, 04 2349/2645, 05 2797/5444, 06 1372/1514, 07 1372/1372, 08 2811/5803, 09 800/800, 10 1926/2068, 11 1097/1393, 12 2163/2459, 13 2541/4870, 14 909/1200 (new/old, none taller). |
| AC-144 | PASS | `git diff ded5d33 f91cfee --stat` outside docs: `public/app.js`, `public/index.html`, `public/styles.css`, `public/engine/strings.js` (+5 lines, four new label pairs, no existing line changed), and `test/change29.test.js`, `test/info.test.js`. For Run P1 and Run P2 the English text, Hindi text, filing steps, spoken lines and the `.ics` href were identical (textContent compared) and `/api/reminder.ics` has the same md5 on both builds. The `#s3` text differs only by the new fold labels. |
| AC-145 | UNVERIFIABLE (in full) | `npm test` 149 of 149 pass, and the walks above found no regression. A manual re-run of every one of AC-1 to AC-130 was not done, and the LLM, Wispr and STT criteria were not run with keys. |
| AC-101 (re-check) | PASS | Real mouse click into `#type-field` at 360x740 (bar top 643): main 8.3; department prompt 7.8; read-back 7.8; details capture 178.1. All at y >= 0 and above the bar top. At 375x812 also in range (25.3, 7.8, 8.0, 214.1). The old behaviour was not compared (no failure). |
| nudgeSetup | PASS | Mic tap before setup: `#lang-group` gets `needs-answer`, no recording started (0 starts). With language chosen and no number answer: `#number-group` gets it. |
| Start again | note | After Start again the number choice is reset, so the type box is disabled until it is answered. Same on ded5d33; not a D-70 change. |

### Built that the spec did not ask for
Nothing found. The fold CSS and one `startAgain` line are within D-70 C.

### Cleanup
Servers on :3199 and :3198 stopped, temporary git worktree removed, headless profiles temporary (no localStorage left), viewports were per-page emulation only. `qa-report.md` is the only file written in the repo.

QA RESULT: ALL PASS

## 30 Nov change

Build: branch `build/jawab`, commits 61c203f..3db9b5a. Spec: AC-106 to AC-130 plus AC-124. Rulings applied: D-67, D-68, D-69 (D-68 Q-S1 and D-69 over AC-120's empty-text wording; D-67 Q-7 over D-62 wording; D-68 Q-S5 and Q-S6 over architecture §19.10 and AC-118 wording).

### Assumptions
- No-key checks used `env -i PORT=3099 node server/index.js` (stopped afterwards); real-mode checks used the running server at http://localhost:3000 (config `{"wispr":false,"llm":true,"stt":true,"tts":true}`). Headless Chrome (CDP) at 375x740 with `speechSynthesis` and speech recognition stubbed; every browser profile was temporary, so no localStorage remains. Scripts and audio are in the session scratchpad and `/private/tmp/claude-501/qa/`. No source or test file was edited.
- AC-119 to AC-121 browser recording needs a microphone and `MediaRecorder`; neither was available, so that half is UNVERIFIABLE live. The server half was run against real Sarvam.
- Keys were never printed by me. One slip: `docker compose config` expanded the `.env` value of `STT_API_KEY` into its own output, so that key appears in this session's tool output. Rotate it if the transcript is shared.

### Test suite
`cd /Users/siddharthprakash/Desktop/RTI && npm test` gives `tests 148, pass 148, fail 0, cancelled 0, skipped 0` (about 21 s).

### Results
| AC | Result | Evidence |
|---|---|---|
| AC-106 | PASS | Two path buttons between language and D-44 question. On first load, after reload (`location.reload()` with info chosen) and after Start again, `path-stuck` is `aria-pressed=true`. localStorage keys held only `jawab.lang` (no path key). Tapping info set `path-info` `aria-pressed=true` and hid `#number-group`. Heading became "Make an RTI to get government information". |
| AC-107 | PASS | No-key, English, no details: story typed, department prompt shown, "Ministry of Jal Shakti" typed, read-back accepted. English and Hindi texts match D-61 with one question "1. How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024". "Ready to file: Yes". No number or date asked. No `/api/llm` call is made in no-key mode (llm=false); not separately sniffed on the network. |
| AC-108 | PASS | Output shows the D-63 department line, the central-only line, fee line; step 4 is the D-63 wording with "Ministry of Jal Shakti". BPL line is in step 7 of the steps list. Steps 1-3 and 5-8 as D-48 (read in the dump, not diffed against D-48 character by character). |
| AC-109 | PASS | Hindi, Devanagari story, English department: prompt "आपको चाहिए जानकारी / Information you want"; typing the English text puts it in the English text, Hindi text keeps the Devanagari. English mode, "जल शक्ति मंत्रालय" gets the "विभाग / Department" prompt. Devanagari for the department (twice) and the information text: draft made, "Ready to file: No", failed check "RTI Online characters" lists the Devanagari characters, nothing transliterated. |
| AC-110 | PASS | 1001-char text: too-long prompt with 1000, field not kept, no prompt used up (department prompt still next). 1000-char text accepted. 101-char department: prompt with 100. 100-char department accepted. With 1000 + 100 chars the English text is 1422 characters (under 3000). Note: a one-word text such as 1001 "x" gives D-7b (D-69 one-word rule), so words were used. |
| AC-111 | PASS | "pata nahi" three times gives the no-draft screen (s2) "This RTI cannot be made yet", the D-60 message and Start again; no output screen. |
| AC-112 | PASS | "nagar nigam Lucknow": D-7e screen with D-58 line, no draft. Text with "electricity" and "Ministry of Power": not blocked, read-back shown. D-69 test (central bodies with state-like words) passes in the suite. |
| AC-113 | PASS | "remove question 1": refusal "At least one question must remain", draft unchanged (D-67 Q-9). "change the date" and "number badlo": D-61 Start-again message in an error-fill card (`card message`, rgb(254,226,226)), spoken, draft unchanged. LLM-mode removal of question 2 of 3 is covered by the suite only (not driven live). |
| AC-114 | PASS | Suite: valid 3+3 reply, nine rejection cases, request body checks (all pass). Live, real Claude `questions` task: an English request with 2020-2024 gave 2 questions with those digits only; a Hinglish request gave 2 questions with "(thekedaar)" and no numbers; a Devanagari request gave 2 questions with no numbers. Counts 1-5, no invented numbers, characters inside the D-48 set. |
| AC-115 | PASS | Suite test passes. Live real-Claude run on the UI path (English story, valid reply) reached the read-back with the LLM question "...from 2020 to 2024?". Devanagari-with-LLM case not driven live. |
| AC-116 | PASS | Heading and step-1 prompt replace the stuck ones. Read-back shown and spoken word for word per D-63 (English; Hindi checked in the Hindi run). Tracker shows steps 1-6 as the flow advances. Panel: "Case / Information request, Office, Information wanted", no number or date row. Summary: case label and "Department (as you said it)", no number or date. `.ics` link `?case=info&department=...` returns an event at 30 Dec 2026 (day 30) with "RTI: Ministry of Jal Shakti". My RTIs entry: "Information request / सूचना हेतु आवेदन", authority "Ministry of Road Transport", "Appeal reminder 30-12-2026". With saved details, the "Yours faithfully, Applicant:" block follows the closing line in both texts. |
| AC-117 | PASS | Prompts seen: department, English-letters (department), English-letters (information), never a fourth; dump showed no "don't have" button (`BTN []`) on every information-path prompt. Suite test passes. |
| AC-118 | PASS | Real server `stt:true,tts:true`; no-env server `{"wispr":false,"llm":false,"stt":false,"tts":false}` and the main screen loaded (HTTP 200). `.env.example` lists `STT_PROVIDER=sarvam` and an empty `STT_API_KEY=` (D-68 Q-S6 over "placeholder values"). README lists both variables and the order (Sarvam, Wispr, browser). Suite test passes. |
| AC-119 | UNVERIFIABLE | The browser recording path (start, stop, WAV post, Speech APIs never started) cannot be driven without a microphone. Live server half: Sarvam returned the right text for a 16 kHz mono 16-bit WAV with `lang=en-IN` ("How much money was spent on the Namami Gange project in Varanasi?") and with `lang=hi-IN` (the Devanagari sentence, exact). The suite covers the engine order and Wispr-not-called by stubs and static checks. |
| AC-120 | PASS | Suite covers key forwarding, no file writes, error/timeout/bad-JSON giving an error status, and the next call going to Sarvam again. Live: the key string was searched with `grep -cF` in `/`, `/app.js`, `/styles.css`, `/engine/storage.js` and `/api/config` (0 hits each) and in `public/`, `docs/`, `README.md`, `.env.example` (no file). A non-WAV body gives HTTP 400. Empty-text case follows D-68/D-69 (200, D-7b), not the AC wording. The browser's D-7k message on a failed call was not driven live. |
| AC-121 | UNVERIFIABLE | The 120 s browser stop was not driven (no microphone). Per D-68 Q-13 the limit stays 120 s and the server splits: a 37.6 s WAV (9 clips joined) returned 200 with all 9 sentences transcribed in order in 1.7 s, which a single 30 s call would not accept. The unit test for equal pieces under 29 s passes. |
| AC-122 | PASS | No-key server: browser without speech recognition shows the D-7i message ("This browser cannot recognise speech; open it in Chrome.") and the type box; typing works. The M-I line "Speech to text: key not set." also appears there; it is the pre-change string (61c203f has it, `noSttKeyLine`) and D-67 Q-14 allows it, but a reader could take it as the STT key, so see Observation 1. Wispr and browser order unchanged (suite). |
| AC-123 | PASS | With `stt:true` the main-screen privacy line reads "Your voice goes to Google (Chrome), Wispr Flow or Sarvam AI" and the Hindi "Google (Chrome), Wispr Flow या Sarvam AI को जाती है". With `stt:false` the line is the old one. README says audio goes to the provider when the key is set and is not stored (README line 62). |
| AC-124 | PASS | `npm test`: 148 of 148 pass, including the AC-1 to AC-105 tests. With "My application is stuck" selected (default) the UI still shows the D-44 number question, the stuck heading and the D-27 opening line. LLM-mode items run with the real key on the information path only. Not re-driven: the full stuck-path UI flows of Round 1. |
| AC-125 | PASS | `/api/config` gives `tts:true` on the real server and `tts:false` with no env (AC-1 loads). Suite test covers the provider and empty-key combinations. |
| AC-126 | PASS | Live, real Sarvam, real mouse taps in headless Chrome: choosing English and the information path made 2 `/api/speak` calls, each played by an `Audio` element (`play`, `ok`, `ended`), and `speechSynthesis.speak` was called 0 times. The earlier synthetic-click run (no user gesture) was blocked by autoplay (`NotAllowedError`) and fell back to `speechSynthesis`, as D-66 intends. hi-IN per-call audio checked via `/api/speak` (valid WAV). No next-step line was sent (calls matched the two prompt sentences). |
| AC-127 | PASS | Fallback seen live for the "audio does not play" case (autoplay block: 2 sentences went to `speechSynthesis.speak`, the flow continued). Error, empty audio and 10 s timeout are covered by the suite (502 `tts_failed` cases, browser wait and watchdog). Long text: a 1000-character sentence took over 9 s and `/api/speak` returned 502 (see Observation 2), so the browser falls back, as specified. |
| AC-128 | PASS | While stub-free real audio played the button showed "Speaking… tap to reply" (also during the fetch, D-67 Q-15) and returned to "Tap and speak" after the audio ended. Tap-to-stop and the watchdog are covered by the suite only. |
| AC-129 | PASS | Suite: stub receives text, lang and key; split at spaces with a lowered limit and audio joined in order; no file-writing import; no logging of text. Live: `/api/speak` returned `audio/wav` (RIFF, 16-bit mono 22.05 kHz, plays with `afinfo`) for en-IN (4.2 s) and hi-IN (2.9 s). Key not found in responses or served files (see AC-120). |
| AC-130 | PASS | With `tts:true`: "the text the app reads aloud goes to Sarvam AI" and Hindi "ऐप जो बोलकर सुनाता है उसका टेक्स्ट Sarvam AI को जाता है". With `tts:false` (no-key server): the old Google line. README line 62 says it. |

### Packaging checks
| Item | Result | Evidence |
|---|---|---|
| Docker | PASS | `docker compose --env-file /dev/null config` is valid and shows `STT_API_KEY: ""` and `STT_PROVIDER: ""`. `docker-compose.yml` lines 14-15 use `${STT_PROVIDER:-}` and `${STT_API_KEY:-}`. `.env.example` has `STT_API_KEY=` empty. |
| Vercel files | PASS | `vercel.json`: `outputDirectory: public`, rewrite `/api/reminder.ics` to `/api/reminder`, `maxDuration` 60 for transcribe and speak, 20 for llm. This differs from §19.10 (160 and 15) as D-68 Q-S5 rules. `api/config.js`, `llm.js`, `reminder.js`, `speak.js`, `transcribe.js` are thin: each calls `handleRequest(req, res, readConfig(), console.log, '<path>')`. The Vercel suite test passes. |
| Vercel preview checks 1-4 (§19.10) | UNVERIFIABLE | Need a deployed preview. |

### Real-mode summary
- Sarvam STT: en-IN and hi-IN WAVs gave correct text (1.4 s and 0.5 s). A 37.6 s WAV was split and fully transcribed.
- Sarvam TTS: en-IN and hi-IN return valid WAV. A 300-character text took 6.6 s (929 KB) and 600 characters took 8.4 s. 1000 and 2490 characters returned 502 after about 9 s, so they cannot be spoken and the app falls back to the browser voice.
- Real Claude `questions`: three requests (English, Hinglish, Devanagari) passed the D-61 checks.

### Observations (not FAILs)
1. M-I shows "Speech to text: key not set." in a browser with no speech recognition on a no-key server. It is old text kept by D-67 Q-14, but AC-122 says no "key not set" text for the STT key. The PM may want to confirm it reads as the Wispr key.
2. `/api/speak` has a 9 s deadline. Sarvam took 6.6 s for 300 characters, so long read-back questions (a 1000-character information text) will often fall back to the browser voice. Also, a text over 2500 characters is rejected (400) by design, so the real server never splits at 2500; splitting is tested only with a lowered limit.
3. The "tracker shows steps 1 to 6 in order" part of AC-116 was seen as the usual per-step tracker (steps already done drop out, as in the existing flow).

### Not asked for
Nothing found that the spec did not ask for.

QA RESULT: ALL PASS

---

## Round 1 (walkthrough fixes + real AI mode)

Build: branch `build/jawab`, HEAD e45d3bd. Spec: AC-97 to AC-105, D-51 to D-59, regression AC-94, and AC-39 plus LLM-mode items in real AI mode.

### Assumptions
- spec.md and docs/decisions.md are the authority. Headless Chrome (DevTools protocol) at 375x740 and 1280x800 (360x740 for AC-101), typing in the D-46 box; speech recognition, `speechSynthesis` (hi-IN, en-IN voices) and the microphone were stubbed, so voice itself is not tested.
- Part A used a no-key server (`PORT=3125 node server/index.js`, config `{"wispr":false,"llm":false}`). Part B used `PORT=3124 node --env-file=.env server/index.js`, config `{"wispr":false,"llm":true}`. The key was never printed or logged. Both servers were stopped by their own PID afterwards.
- No source or test file was edited. Scripts are in `/private/tmp/claude-501/qa/` (`drive.mjs`, `a*.json`, `b*.json`).

### Test suite
`cd /Users/siddharthprakash/Desktop/RTI && npm test` gives `tests 114, pass 114, fail 0, cancelled 0, skipped 0` (about 20.7 s).

### Part A results
| AC | Result | Evidence |
|---|---|---|
| AC-97 | PASS | `speak` stubbed so `onend` never fires. The hold button showed "Speaking" at 0.9 s and "Tap and speak" (ready) at 5.9 s (first utterance 28 chars: 28 x 90 ms + 3 s = 5.5 s). `speechSynthesis.cancel` was called. A multi-sentence read-back was passed to `speak` as one utterance per sentence (separate "I understood...", "This RTI will go to...", "Question 1..." items). |
| AC-98 | PASS | Read-back shows "Start again / फिर से शुरू करें". Tapping it gives the main screen: both number buttons `aria-pressed=false`, type box disabled, case panel hidden. After "No", a typed ration-card story gave the D-7e state message, not the D-7h message. |
| AC-99 | PASS | "No", no number added: summary row "Don't have one / नहीं है", panel row the same, no "Not given" box, no warning element, "Ready to file: Yes" (375 and 1280). |
| AC-100 | PASS | English mode: `chk` over every `.pair` found en first in DOM and a larger computed font on main, follow-up, read-back, no-draft, output, details and My RTIs (0 bad pairs of 4 to 20 per screen). Read-back lines match D-54 word for word. Hindi mode, "No": example is 'तारीख़ बदलो' / 'tareekh badlo'; Hindi stays first. |
| AC-101 | PASS | At 360x740, a real mouse tap on the type box (CDP `Input.dispatchMouseEvent`, focus emulation) on the follow-up and read-back screens left the prompt top at 8 px, above the bar top (501 px). Prompt is before the type box in DOM order on main, follow-up and read-back. Details-capture screen not measured at this size. |
| AC-102 | PASS | "I applied for a passport in March and it is stuck" gave "Which year did you apply in?", with the "I don't remember the year" button. "2031" and "1999" re-asked. "2025" gave "March 2025" in the read-back and both texts. The "I don't remember the year" button path is unit-tested only (not driven in the UI). |
| AC-103 | PASS for the new label, UNVERIFIABLE for old entries | "PF or pension (EPFO) / पीएफ / पेंशन (EPFO)" shown on read-back, summary and panel; template text unchanged. Old saved My RTIs entries keeping their label was not driven in the UI. |
| AC-104 | PASS | State screen shows the D-58 line word for word under the D-7e message. `speak` received only the two D-7e sentences. |
| AC-105 | PASS | On My details, हिंदी / English buttons present. Tapping one set `aria-pressed=true` on it only, `localStorage jawab.lang` = "hi" then "en", next recognition `lang` = "en-IN", and the main screen showed the same choice pressed. |
| AC-94 regression | PASS | 114 of 114 tests; full English "No" flow ran to the output with Ready: Yes and no character outside the allowed set. |

Observation (not a FAIL, not in the spec): in no-key mode the rule parser did not take the date from a Hinglish sentence such as "Mera passport ka application 12 March 2025 se atka hai", and asked for the date. The same date typed alone ("12 March 2025") worked. I did not check whether this behaviour is older.

### Part B: real AI mode (about 10 calls to the model, 13 counting the 3 direct curl calls)
Allowed set: A-Z a-z 0-9 , . - _ ( ) / @ : & ? \ % space newline. In all five finished flows the English text had 0 characters outside it, and no "null", "None", "undefined" or invented fact.

| # | Flow | Extracted by the AI | Follow-ups | Result |
|---|---|---|---|---|
| 1 | English, No. "PF claim stuck since March ..." | case pf, month March, no year | Asked "Which year did you apply in?" (D-56). "2025" gave "March 2025". | PASS. English text 1017 chars, bad chars none. |
| 2 | Hindi, Yes. Hinglish passport, file number DL1074567890123 | passport, number DL1074567890123, date null, still_missing date | Asked for the date. "I don't remember the date" gave the read-back with the number. | PASS. Number in both texts, "Not given: date applied", Ready: Yes. 1053 chars, bad none. |
| 3 | English, No. Tax refund, filed 5 August 2024 | itr, date 5/8/2024, nothing missing | No follow-up, went straight to the read-back. | PASS. "5 August 2024", CBDT. |
| 4 | Hindi, No. "Meri pension ... 3 June 2025" | no case, `pension_unspecified` true, date 3/6/2025 | Showed the three AC-93 buttons (PF or pension (EPFO), Central government pension, NPS). The first gave the EPFO read-back. | PASS. Text "3 June 2025", 1018 chars, bad none. |
| 5 | Typed correction at the read-back (flow 3) | task `correct` | See FAIL below. | The result was right (12 September 2024 in both texts) but only through the rule-based fallback. |
| 6 | English, No. Ration card | `state_matter` true, no case | The model's own prompt (asking about a central body) was not used; the fixed D-7e message and the D-58 line were shown. No draft. | PASS. |

#### FAIL: the AI `correct` task never succeeds (AC-39 and the LLM correction path)
- Evidence: `POST /api/llm 502 task=correct outcome=invalid` on all 4 calls (1 via the UI, 3 direct). The page received `{"error":"llm_failed"}`. The server's `validCorrect` check rejects the model's reply. I did not edit code to find why.
- The citizen sees the right result because the app falls back to the rule-based correction ("change the date" worked). So AC-12 to AC-26 outcomes hold, but the LLM correction path (spec §LLM mode, AC-39 "AC-23 to AC-26 pass" in LLM mode) is not working.
- Reproduction, UI: `PORT=3124 node --env-file=.env server/index.js`; open http://localhost:3124; tap English, tap "No"; type "I filed my income tax return for assessment year 2024-25 on 5 August 2024 and my refund is still not received from the income tax department." and Send; at the read-back type "Actually the date is 12 September 2024, please change the date" and Send; see `task=correct outcome=invalid` in the server log.
- Reproduction, direct: `curl -s -X POST localhost:3124/api/llm -H 'content-type: application/json' -d '{"task":"correct","transcript":"change the date to 12 September 2024","context":{"case_id":"itr","question_count":4}}'` returns `{"error":"llm_failed"}` (HTTP 502). The same for "remove question 2" and a number change.

### Verdicts
- AC-39: FAIL (extraction, follow-ups, case choice, year question, state matter and output text all pass in LLM mode; the `correct` task fails as above).
- AC-97 to AC-102, AC-104, AC-105: PASS. AC-103: PASS for the new label, UNVERIFIABLE for the old-entry label. AC-94: PASS.
- LLM items: extract task PASS; correct task FAIL; D-1 (the AI writes no RTI text) PASS, as the English text was always the template with only the facts filled in.
- Nothing was found that was built and not asked for.

QA RESULT: FAILURES PRESENT

---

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
