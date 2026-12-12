# Developer plan (PLAN mode): final round, 12 Dec 2026, "Grievance help, then fix"

This file is the plan for this round only: spec.md §3.11, AC-146 to AC-175 and Appendix T (lines marked "(12 Dec)"), and design.md section 12 with the 12.13 answers. It replaces the plans of the earlier rounds (28 Nov to 30 Nov). Those are kept in git history: `git show 0de8c52:assumptions.md`. architecture.md is not changed this round (instruction from the main session).

**Deadline.** Live by Sun 13 Dec 2026, 5 pm IST, including a Vercel preview check in Claude mode and Siddharth's explicit yes for production (AC-170). Plan written Sat 12 Dec, about 9:15 pm IST, so about 19 hours remain for build, QA, review, preview and production.

**Starting point.** The branch `spec/grievance-help` differs from `main` (0de8c52) only in docs (spec.md, design.md, HANDOFF.md, docs/spec-questions-grievance-help.md). The code in public/, server/, api/ and test/ is exactly the 0de8c52 code, so a test that fails on the current tree fails on 0de8c52 (AC-169). `npm test` passes here today: 160 tests, 0 failures (Node 22 in this session; package.json asks for 24.x, which only Vercel uses).

## 1. Assumptions

### 1.1 Environment

1. **No keys here.** Claude mode is tested in this session only against local stubs (the existing `startStub` / `llmAdapter` / `toolUse` helpers in test/helpers.js). Real Claude-mode checks (AC-161 last bullet, AC-168 Claude half, AC-170) happen on the Vercel preview made by pushing `spec/grievance-help`.
2. **Browser checks.** `google-chrome` and a global `playwright` are installed here. The DOM parts (AC-158, AC-159, AC-160, the DOM halves of AC-161, AC-162, AC-163, AC-164) are reproduced and re-checked by Playwright scripts kept in the session scratchpad, not in the repo: the project has no npm dependencies and `npm test` has never run a browser (earlier rounds' rule, old assumptions A.15 and 30 Nov A.9). Each script's steps and its before/after output are given in the BUILD summary so QA can put them in qa-report.md (AC-169: "a test or recorded steps"). `speechSynthesis`, speech recognition and the clipboard are stubbed, as in earlier QA runs.
3. **Network.** This session reached `pib.gov.in` and `api.anthropic.com`. These were refused by the proxy: `epfigms.gov.in`, `epfindia.gov.in`, `www.epfindia.gov.in`, `pgportal.gov.in`, `sansad.in`, `labour.gov.in`, `rtionline.gov.in`, `vercel.com`, `www.businesstoday.in`, `upstox.com`, `cleartax.in`, `en.wikipedia.org`, `www.google.com`. I did not test further hosts. `*.vercel.app` was not tested and is likely blocked too (vercel.com is).
4. **Commits.** Work is committed on `spec/grievance-help` in small commits. For each problem, the reproducing test is committed first on its own ("test: reproduce problem n"), then the fix, so the failing state is on record. Nothing is pushed until the never-cut work passes `npm test` (a push makes a preview). Before every push, every key name in `.env.example` is checked with `git grep` against tracked files (HANDOFF rule 5); this session holds no key values. Nothing goes to `main` without Siddharth's yes.

### 1.2 Readings of the spec and design (taken as written, no new product decisions)

5. **Early stop (§3.11.3)** is a new list next to the D-7e list in authorities.js, checked in `handleTranscript` on the story only, before any `/api/llm` call on both paths (the D-61 questions call on the information path included), so AC-146's "no request to /api/llm" holds. Matching uses the existing `containsPhrase` on normalised words (case-insensitive, nukta removed), so "ज़मीन" and "जमीन" both match. The existing D-7e check after no central match, and the D-63 department check, stay as they are. A department answer (and a new department in the office change, cut 2) also goes through this list, as §3.11.6 says.
6. **PF facts are taken by rules in both modes** from the story and every follow-up or identifier answer, after a number-form pass (§3.11.4 "Number forms"): Devanagari digits, digit groups split by spaces or Indian commas, and Hindi/Hinglish number words 1 to 99 with सौ/sau, हज़ार/hazaar, लाख/lakh, and digit-word runs. Two reading rules are mine, because the spec gives the forms but not the edge:
   - a run of **4 or more** single-digit words (zero to nine, शून्य to नौ, ek to nau) is read as one digit string ("एक शून्य शून्य दो …" = 100…); shorter runs are read as numbers, so "do teen din" is not "23";
   - the number-word list holds the Appendix T spellings plus the common Latin spellings of each word I know; an unlisted spelling is not converted (it then falls to D-7h in a correction, or is not taken from a story).
7. **EPFO office** ("a place named with office / ऑफिस / दफ़्तर"): the word next to the office word, skipping a fixed list of non-place words (the, a, my, PF, EPF, EPFO, wale, wala, waale, ka, ki, ke, mein, se, baar, बार, gaya, गया, numbers and digits, and the change and negation words). So "do baar office gaya" (AC-12 story, AC-150) sets no office, "the Noida PF office" sets Noida, "Delhi wale office" sets Delhi, "office Delhi ka" sets Delhi. In a correction, a place followed by a negation ("Pune nahi", "पुणे नहीं") is the old one and the last other place is taken (C4). The value is the word as said.
8. **Claim number never equals the UAN or amount.** The UAN and amount are taken first; their tokens are then removed from the claim-number candidates. In Claude mode, an LLM `number` equal (digits only) to the UAN or amount is dropped too: that is the 7 Dec live bug.
9. **Applied-date cue.** P2-2 ("August 2025 mein claim dala tha") must give "August 2025" with no date prompt, so "dala tha" / "daala tha" / "डाला था" are added to the D-30 applied cues. "डेट" is added to the date keywords for C6 HD. These are the only changes to existing word lists, and only because Appendix T rows need them.
10. **Status** is a new missing fact for `pf` only, asked in the existing rounds (§3.11.2). The LLM's `still_missing` check (`llmPromptFor`) ignores it, as it ignores the D-56 year today; the app appends the status line and the three buttons (design 12.2). A status tap works like a D-45 tap (`#case-buttons`), and the round ends when every fact asked is settled.
11. **Rejection count wording.** Count 1 gives "It was rejected once." / "यह दावा एक बार खारिज किया गया।"; n ≥ 2 gives "It was rejected n times." / "यह दावा n बार खारिज किया गया।"; no count gives "It was rejected." (W-A expects "It was rejected 2 times.").
12. **R1–R4 and removal.** `removed_questions` keeps slot numbers 1 to 4, which index R1–R4 or the D-1 four. If the status changes after a question was removed, the same slots stay removed. The spec does not say otherwise.
13. **Identifier prompts (§3.11.5)** are a new step in the `followup` phase after the rounds, one at a time, in the table order, outside the three-round budget. The UAN re-ask shows the 12.13 message ("UAN में 12 अंक होते हैं। कृपया फिर से बताइए।" / "UAN has 12 digits. Please say it again.") above the prompt, spoken; a second wrong answer leaves the UAN not given.
14. **Passport file number given at the identifier prompt** goes into the identifiers sentence ("Details to identify my application: Passport file number: …"), as §3.11.5 says for every non-pf identifier. The case's number field stays empty, so the panel and summary keep "Don't have one" (D-53). This is a literal reading; see question M-2.
15. **Progress facts** are matched by fixed phrases only. For the passport facts, the outcome is decided by the first done-word or negation within the 4 words after "verification" / "वेरिफिकेशन" (Story D "हो गया लेकिन … नहीं आया" = done; P4-2 "abhi tak nahi hua" = not done). The documents fact matches the listed phrases and their English word-order variants ("submitted the documents"), not "jama" alone.
16. **Left-out values.** A Devanagari office or identifier is kept in the Hindi text and left out of the English text and the grievance text, with the existing D-48 message and the field's label in place of {नाम/पता} / {name/address} (12.13 answer 4: wording unchanged). An office with any other character outside the D-48 set is also left out of the grievance text, so AC-164's "every character is in the D-48 allowed set" always holds; in the English RTI text such a character is handled by check 6, as today.
17. **Grievance block (cut 5)** is rendered from one function in template.js, so the copy button and the fold hold the same text (AC-164). The order block is never cut (design 12.12). Both sit in one wrapper above the summary card (12.13 answer 1). The 400 px cap is measured, not enforced (12.13 answer 2).
18. **Claude mode (§3.11.8), as I plan to build it unless the main session says otherwise (question M-1):**
    - `/api/llm` extract gets optional new fields (uan, amount, status, rejection_count, rejection_date, form, office, identifiers, progress_fact_ids) and correct gets an `ops` list. The server makes an invalid new field null instead of failing the whole reply (as D-71 does for `department_suggestion`), and keeps today's exact-key checks for the old fields.
    - The app checks each LLM value against **all** transcripts of the run (story, answers), after number-form conversion, and drops it per §3.11.8.
    - **New fields are rule-first:** the rule value is used when the rules found one; the LLM value fills only a field the rules left empty. For a correction, a reply in which the rules recognise at least one operation is applied by the rules; otherwise the LLM's ops are used, each checked. Case, claim number and date stay LLM-first as today (D-8), with check 8 above.
    - Reason: Appendix T must pass in both modes, and only the rules can be tested before the preview. Rule-first still meets AC-157 (a dropped value gives the no-key result).
19. **Tracker (cut 1)** is set in app.js: step 4 on the first `input` event in the type box on the read-back, on a speak tap, and on "Looks right, continue"; step 6 on the .ics click (already wired at app.js line 1373). HANDOFF says step 6 "never becomes active", but the handler exists, so the reproduction may show the cause is elsewhere (for example the download navigating). If it does not reproduce on localhost, I record the exact steps and the result, and check on the preview before changing anything.
20. **Send button (AC-158) and mic (AC-159)** are fixed in styles.css and, only if the reproduction shows it is needed, in `placeControlsIn` in app.js. The cause in design 12.6 (the label height changing) is a hypothesis until reproduced.
21. **Existing tests.** Assertions that AC-167's amendments change (PF read-back and text, AC-35/112 timing, AC-86 to AC-88 runs, AC-113 wording, the LLM schema exact-key tests) are updated only after they are seen failing for that reason. No other existing test is touched.

## 2. Files I intend to change

| File | Change |
|---|---|
| public/engine/authorities.js | §3.11.3 body-name list and information-path exception phrases |
| public/engine/extract.js | number-form conversion; UAN, amount, status, count, office, form, rejection date; claim-number exclusion; the two cue additions (assumption 9); multi-operation corrections; progress-fact matching; [cut 2] office-change detection; [cut 3] ordinal and option matching |
| public/engine/strings.js | status line and buttons; identifier labels, prompts, button, UAN re-ask message; R1–R4; PF, identifier and progress sentences; order and grievance block strings; `leftOutMessage` taking a label; [cut 2] button and new Start-again message; [cut 3] options prompt |
| public/engine/template.js | `pf` texts and R1–R4; identifiers and progress sentences; read-back pairs; grievance text; output data for the blocks, left-out labels and the hidden file-today line |
| public/engine/dialogue.js | session fields; early stop; status as a fact and its buttons; identifier step and its button; multi-operation read-back; LLM merge and checks; [cut 2] office change; [cut 3] `department_options` |
| server/llm.js | optional new extract fields, `ops` in correct, prompts; [cut 3] `department_options` |
| public/app.js | status and identifier buttons; UAN message; order and grievance blocks with copy and closed fold; file-today hidden for pf; AC-158/159 if needed; [cut 1] tracker; [cut 2] office button; [cut 3] option buttons |
| public/index.html | order and grievance block markup on S3; [cut 2] the office button on S1 |
| public/styles.css | fixed speak-label height (AC-158); mic visible (AC-159); no new component styles (design 12 reuses them) |
| test/final12.test.js (new) | every §3.11 rule and the engine half of each Appendix T row, in both modes (rules, and the Anthropic stub through `/api/llm`) |
| existing tests | only the amended assertions (assumption 21) |
| docs/research.md | EPFO grievance portal name, URL and field limits; N; consultant fees; market figures; each sourced or "unverified" |
| README.md | AC-171 |
| docs/deck/deck.html, docs/deck/Jawab-pitch-deck.pdf | positioning; four new slides (AC-172 to AC-175); PDF printed with headless Chrome |

Not changed: spec.md, design.md, architecture.md, docs/decisions.md, server/index.js, server/ics.js (the .ics is unchanged), api/*.js, vercel.json, package.json.

## 3. Order of work

Never-cut work first. The cut items come last, in reverse cut order, so the first item to cut is the last one built and can be dropped by not building it. Each step is: reproduce (failing test or recorded steps), commit the test, fix, re-run the same test, run `npm test`.

| # | Work | ACs | Cut | Time |
|---|---|---|---|---|
| 0 | Research, time-boxed, done first because the portal details feed the grievance block, README and deck (section 5) | 163, 164, 173, 174 | N only is cut 4 | 1 h |
| 1 | Problem 1: early stop | 146, 147 | never | 0.5 h |
| 2 | Problem 2: number forms, PF facts, text, R1–R4, status follow-up, read-back | 148–151, 156 | never | 3 h |
| 3 | Problem 3: corrections | 152, 153 | never | 1.5 h |
| 4 | Problem 4: identifier prompts, progress facts, left-out labels | 154–156 | never | 1.5 h |
| 5 | Claude mode: server schema, merge, checks, stub tests | 157, both-mode rows | never | 1.5 h |
| 6 | Problem 5: Send button | 158 | never | 0.5 h |
| 7 | Problem 6: mic visible on a phone | 159 | never | 0.5 h |
| 8 | Order block; file-today hidden for pf; other cases unchanged | 163, 166 | never | 0.5 h |
| 9 | README, deck, PDF | 171–175 | never | 1.5 h |
| 10 | Regression: full `npm test`, update amended assertions; **push for the first preview** | 167, 169 | — | 0.5 h |
| 11 | Grievance block and text | 164 (else 165) | cut 5 | 1 h |
| 12 | N in order line 2, if research found a source | 163 bullet 2 | cut 4 | 0.2 h |
| 13 | Railway options | 161 | cut 3 | 1 h |
| 14 | Change the office without Start again | 162, C8, W-C change | cut 2 | 1 h |
| 15 | Tracker steps 4 and 6 | 160 | cut 1 | 0.5 h |
| 16 | Second push; preview for QA | 168, 170 | — | — |

**Estimate:** never-cut work (0 to 10) about 12.5 h; cut items (11 to 15) about 3.5 h; total about 16 h of build time. That does not fit with QA (2 to 3 h), review (1 h), a fix round and the preview check before 5 pm, so cutting is likely. Proposed checkpoints (IST, Sun 13 Dec), each decided by the main session:
- 06:00: if step 10 is not done, items 11 to 15 are cut (11 falls back to AC-165 wording, a few lines).
- 09:00: whatever of 11 to 15 is not done is cut; QA starts on what is built.
- 14:00: the preview has passed the Claude-mode rows, or production waits for Siddharth's call.
- 16:00 at the latest: Siddharth's yes and the push to `main`, leaving an hour for AC-170's production check.

## 4. Reproduce-first tests (AC-169)

All run on the current tree (same code as 0de8c52) before any fix. Engine tests are in test/final12.test.js; B marks a Playwright script with recorded steps.

| Problem | Reproduction | Fails today because |
|---|---|---|
| 1 | W-B (Hinglish story B, information path) and P1-3 ("RTO mein driving licence…", stuck, No), no-key and with the LLM stub: the first view must be `no_draft`/state and the stub must get no request | B gets the department prompt (or a D-71 suggestion in Claude mode, after a `/api/llm` call); P1-3 gets a case follow-up |
| 2 | W-A story A, stuck, English, Yes, no-key and with the stub returning `number: "100234567890"` (the 7 Dec live reply): text must contain "for Rs 48000", "(EPFO office: Pune)", "My UAN is 100234567890.", "It was rejected 2 times." and R1–R4 | none of these exist; Claude mode puts the UAN in the claim part and says "It has not been decided yet." |
| 3 | From S1, W-A-corr line 1 and rows C1, C2, C3, C5, C7 (EN form) | each gives the D-7h message (C6 EN and HL already work today and stay as regression guards) |
| 4 | W-D (story D, Hindi, No, "जनवरी 2026"): after the year answer the next view must be the passport-file-number prompt; the text must contain "Police verification has been completed." | it goes straight to read-back; the fact is dropped |
| 5 | B: 375×667, English, stuck, Yes, follow-up screen with `speechSynthesis` stubbed: `#type-send` rect while speaking and 1 s after `onend`, then the same for the D-51 watchdog end | HANDOFF measured about 48 px of movement |
| 6a tracker | B: read-back, type one character: tracker text must be "Step 4 of 6"; then .ics click must give "Step 6 of 6: Reminder" | step 4 is set only on Send or a speak tap; step 6 to be confirmed (assumption 19) |
| 6b mic | B: 375×667, each AC-159 setup combination: speak button inside the viewport and `elementFromPoint` at its centre is the button | HANDOFF: step 1 is 2,677 px tall and the mic is out of sight |
| 6c railway | Engine, information path, story C, questions stub returning `department_suggestion: "Ministry of Railways, Indian Railways (Northern Railway / East Central Railway)"` and `department_options`: no shown department contains "/" | today the "/" name is accepted by D-71's checks and shown |
| 6d office | Engine, from S2: "office badlo, East Central Railway" must give a read-back with that department | today it gives the D-61 Start-again message |

## 5. Research (docs/research.md)

Each item is recorded with its source URL and the date read, or marked "unverified". Nothing unsourced reaches the app, README or deck as a fact.

| Item | Where I would look | Host status here |
|---|---|---|
| EPFO grievance portal name and URL (I expect EPFiGMS at epfigms.gov.in; to be confirmed) | epfigms.gov.in, epfindia.gov.in, PIB releases | epfigms and epfindia blocked; pib.gov.in reachable |
| Its grievance text field limit | the portal's form or FAQ | blocked; likely "unverified" |
| N, days to wait before the RTI | EPFO Citizen's Charter or grievance FAQ (epfindia.gov.in), PIB, parliament answers (sansad.in) | mostly blocked; if not sourced, line 2 has no days (cut 4) |
| PF consultants' fees | consultant sites, news | blocked; shown as "unverified" |
| Market figures (EPFO claims, rejections, grievances) | EPFO annual report, PIB, parliament answers; research.md already holds sourced figures from 28 Nov | PIB reachable; earlier sourced figures reused with their citations |

The WebSearch and WebFetch tools may reach hosts that curl cannot; I will try them once per item, then stop at the 1-hour box. Hosts to allow if Siddharth wants these verified: `epfigms.gov.in`, `www.epfindia.gov.in`, `pgportal.gov.in`, `sansad.in` (question S-3).

## 6. AC coverage

| AC | Covered by |
|---|---|
| 146, 147 | engine tests (both paths, both modes, each body name and exception); stub request count |
| 148, 149, 151 | engine runs of W-A, P2-1 to P2-3 and the AC-151 stories, both modes |
| 150, 155 | unit tests on the text builders |
| 152, 153 | engine runs of C1–C7 × 4 forms and W-A-corr, both modes |
| 154, 156 | engine runs of W-D, P4-1 to P4-3 and the AC-154 bullets; D-6 check 6 |
| 157 | `/api/llm` stub with each bad field; stub error and a 16 s stub |
| 158, 159, 160 | B scripts |
| 161, 162 | engine tests and B scripts; the real-Claude bullet of 161 on the preview |
| 163 to 166 | output data tests; B scripts for position, fold and clipboard; limit test if a limit is sourced |
| 167, 169 | full `npm test`; amended assertions; section 4 |
| 168, 170 | QA on localhost and on the preview; production after the yes |
| 171 to 175 | text checks on README.md and on `pdftotext` of the PDF; `pdfinfo` for pages and size |

## 7. Questions

### For Siddharth (only his calls)

- **S-1. Keys on the preview.** Are `ANTHROPIC_API_KEY` (and the Sarvam key) set in Vercel for the **Preview** environment, not only Production? Without them the preview runs in no-key mode and the Claude-mode half of AC-168 and AC-170 cannot pass.
- **S-2. Who runs the preview check.** This session most likely cannot open `*.vercel.app` (vercel.com is blocked), and Vercel previews may sit behind Vercel's login. Either Siddharth runs the Claude-mode rows on the preview himself, or he allows the preview host in this environment's network settings and turns off preview protection (or gives a bypass through the environment's secrets, never in chat).
- **S-3. Research hosts.** Allow `epfigms.gov.in`, `www.epfindia.gov.in`, `pgportal.gov.in` and `sansad.in` so the portal, N and figures can be sourced, or accept "unverified" for all of them (then N is dropped, cut 4).
- **S-4. Production yes.** He needs to be available on Sun 13 Dec between about 14:00 and 16:00 IST to give the yes, so production is live and checked before 5 pm.

Wording reviews (open questions 50 and 51) stay with him; the text ships as drafted.

### For the main session (not Siddharth's calls; I follow the plan as written if it is approved)

- **M-1.** Claude mode rule-first for the new fields and for corrections the rules recognise (assumption 18), rather than LLM-first for everything. The literal LLM-first reading adds about 1 h and makes Appendix T in Claude mode depend on untested model behaviour.
- **M-2.** Passport file number given at the identifier prompt goes into the identifiers sentence, and the summary still says "Don't have one" (assumption 14). The alternative is to make it the number (then the summary shows it, and the identifiers sentence does not).
- **M-3.** The reading rules in assumptions 6, 7 and 15 (4-word digit runs, the office stop-word list, the 4-word window for verification).

## 8. Risks to the deadline

1. **Time.** About 16 h of build against about 19 h left, before QA and review. Cut checkpoints in section 3.
2. **Claude mode is untestable here.** The first real check is on the preview, late in the day, and depends on S-1 and S-2. A model reply that differs from the rules can fail a row in Claude mode; assumption 18 limits this.
3. **Preview access** (S-2): if nobody can run the preview checks, AC-170 cannot pass before production.
4. **Research hosts blocked** (S-3): the portal URL, field limit, N, fees and new figures will probably be "unverified".
5. **Step 6 may not reproduce** on localhost (assumption 19); then AC-169's part for it is recorded steps only.
6. **Deck PDF fonts.** The old PDF was printed by headless Chrome on a Mac. Printing here uses Linux fonts, so text may reflow and slides may clip (`overflow:hidden`). I check every page as an image before committing.
7. **Height caps.** The order and grievance blocks are about 800 px against the 400 px AC-167 allowance (design 12.7 estimate); the main session rules on the measured value (12.13 answer 2), which may take time at QA.
8. **Usage.** Siddharth is on the Pro plan; this plan uses no extra subagents beyond the workflow's.

## 9. Noticed, not acting on

- `package.json` asks for Node 24.x; this session has Node 22. Tests pass on 22; nothing changed.
- The AC-12 story "do baar office gaya" would set the office to "baar" under a naive "word before office" rule; assumption 7 avoids it. Reported in case the PM wants the stop-word list reviewed.

## (13 Dec, 00:28 IST) Siddharth's approval of this plan

Approved by Siddharth ("go with your recommendations, start the build"). His answers to the plan's questions:
- **S-1:** he checks that the Claude and Sarvam keys are set for Vercel's Preview environment, not only Production.
- **S-2:** he turns off Vercel Authentication for previews and sends the preview link. The main session adds that exact host to this session's network (with his approval) and runs the Claude-mode rows itself.
- **S-3:** allowed. The session's network now also reaches epfigms.gov.in, www.epfindia.gov.in, pgportal.gov.in and sansad.in (environment "jawab-rti-voice"). Source figures there; anything not found stays marked unverified.
- **S-4:** he is reachable about 14:00–16:00 IST Sunday for the production yes.
- **M-1, M-2, M-3:** accepted by the main session as proposed.

### (13 Dec, about 00:45 IST) Main-session ruling R-1

Row W-A ("I applied for PF withdrawal in March 2025 from the Pune office") conflicts with D-32 addition (a) ("from" after a date never counts). Ruling: the English "from" counts as a D-32 after-marker only when it is not followed by "the", "a", "my" or "our"; se / से / since / tak / तक are unchanged. Kept behind one constant (`FROM_PLACE_WORDS` in public/engine/extract.js). Reason: Appendix T fixes the W-A result in both modes, and "from the Pune office" names a place, not a date range.

## (13 Dec) Main-session ruling R-2: height of the PF order and grievance blocks

Siddharth approved (12 Dec, "go with your recommendations") that the spec's fixed wording stays and the main session rules on the measured height. Measured by the developer at 375 px, fold closed: 736 px (Hindi) and 739 px (English). Ruling: the cap of 400 px in design 12.13 is replaced by 800 px, which the designer's estimate of the fixed wording already assumed. No text is shortened. QA records the measured value again and passes it if it is at most 800 px.

## (13 Dec) Main-session ruling R-3: problems 5 (Send button) and 6b (mic on phone)

QA round 1 and the developer both found that neither problem reproduces (Send moves 0.0 px; the mic stays in view), on the final code and on 0de8c52, in an emulated Chromium at 375x667. Reproduce-before-fix (CLAUDE.md rule 5) means no code change. AC-169 asks for a failing reproduction for each problem; for these two none exists, so for them AC-169 is recorded as "could not reproduce", not as PASS. The tests that pin the required behaviour (AC-158, AC-159) stay in place. This is reported to Siddharth, who may test the preview on a real phone (real fonts, on-screen keyboard).
