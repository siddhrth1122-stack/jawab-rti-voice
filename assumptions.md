# Developer plan (PLAN mode): Jawab, RTI by voice

Written 28 Nov 2026 from:
- spec.md, design.md and architecture.md (all approved);
- docs/decisions.md (D-1 to D-33) and docs/research.md.

No code has been written. Where design.md lags D-24 to D-33, decisions.md wins (architecture.md, line 9).

Scope of this build:
- the app, its tests, the Dockerfile, docker-compose.yml, .dockerignore, .gitignore, .env.example, package.json and README.md.
- Not in this build: the pitch deck PDF, the demo video, the GitHub push and the live link.

Section 5 lists the questions. Q1 to Q4 block parts of the build. Q5 to Q11 need a yes/no on a proposed rule. Approving this file without comment approves every "Proposed" rule in section 5.

---

## 1. Assumptions

Each assumption names its source. An assumption marked **(needs approval)** is not fully backed by the documents. It is repeated as a question in section 5.

### 1.1 Environment and stack

1. **New project.** The folder holds only planning files (spec.md, design.md, architecture.md, docs/, CLAUDE.md, WORKFLOW.md, .claude/, .DS_Store). There is no git repo and no code (folder listing; spec Assumption 10).
2. **Stack** (architecture §3, D-16):
   - Node.js 24 LTS, built-in modules only;
   - no npm dependencies, no lock file, no bundler;
   - the browser side is plain HTML, one CSS file and vanilla ES modules, with nothing loaded from a CDN;
   - tests use `node:test` and `node:assert`.
3. **Node version.** This Mac has Node v26.13.1 and the Docker image is `node:24-slim`. I will use only APIs that exist in Node 24 and run the tests with the local Node 26.
4. **Docker is not installed** on this Mac: no `docker`, colima, podman or OrbStack. I cannot run `docker compose up` myself. See Q2.
5. **Claude is called with built-in `fetch`, not the Anthropic SDK** (architecture §3, "no Anthropic SDK"). The Claude API reference recommends the SDK by default, but the approved architecture rules it out.
6. **Model ID.**
   - `claude-haiku-5-5` is listed as a current Messages API model in the Claude API reference (model table cached 2026-11-03).
   - I cannot check it live, because I have no key and must not ask for one.
   - It stays the default, overridable with `ANTHROPIC_MODEL` (architecture §11).
   - QA confirms it in LLM mode when the server logs show `outcome=ok` (architecture §11).
7. **`anthropic-version: 2023-06-01`** (architecture §9.5) is still accepted.
8. **Forced `tool_choice`** (a named tool) is accepted by `claude-haiku-5-5`. It skips thinking on that call, which is fine here.
9. **`temperature: 0` is not accepted** by `claude-haiku-5-5`. Per the Claude API reference, on API version `2023-06-01` Haiku 5.5 accepts only `temperature` 1 and returns 400 for any other value. architecture §9.5 sets temperature 0. See Q1.

### 1.2 Behaviour taken as written (no new decisions)

10. The engine order for one transcript is architecture §4.3, exactly.
11. The template, strings and table are copied character for character from D-1, D-5, D-7, D-17, D-18, D-19, D-27, D-28, D-29 and D-33. The main-screen privacy line is the D-33 text.
12. **English date preposition.**
    - The English template's `{ on {date}}` uses "on" for a full date and "in" otherwise. This follows architecture §5.2 ("on" when a day is given, otherwise "in"), applied to the template as well as to the read-back.
    - Hindi uses को / में per D-1 and D-24.
13. **Dates.** A date counts only if it has a month or a year (D-30).
    - Day + year with no month: the day is dropped and only the year is kept. Nothing is filled in. This follows D-30's "bare day is ignored".
    - Numeric dates in the form DD/MM/YYYY, DD-MM-YYYY or DD.MM.YYYY are read day first (Indian order).
    - Years count only in the range 1900–2099 (architecture §5.2).
14. **Missing facts after round 3.** Any number or date still missing when the third round's answer has been processed is listed under "Not given" (AC-15). Facts marked "pata nahi" are listed there too (AC-16).
15. **"Not given" and the department.** The department can never appear under "Not given" (architecture §16 observation 2, D-25). The code supports only the number and the date there.
16. **Grounding check** as architecture §7.1:
    - it runs after rule-based extraction, after LLM extraction and after every correction;
    - a number is kept exactly as transcribed, trimmed;
    - a day and a year are rendered as Latin digits; month names are rendered in Devanagari or English.
17. **D-6 check 3** fails if either text contains `{`, `}`, or the literal strings `undefined` or `null`. These are how an unfilled slot would show up in JS.
18. **D-6 check 4.** The 3000-character cap is one constant, counted in code points (architecture §7.1).
19. **Keyword matching.**
    - Matching is case-insensitive and whole-word (a keyword phrase must match whole words). It is not a substring match, so "esi" does not match inside "designation" and "itr" does not match inside "nitrogen".
    - Word boundaries are Unicode-aware. JS `\b` is ASCII-only, so Devanagari vowel signs and virama count as part of a word.
    - Before matching, text is NFC-normalised, the nukta (U+093C) is removed, and chandrabindu is treated as anusvara. This makes तारीख / तारीख़ and हाँ / हां equal. The same normalisation is applied to both sides.
20. **Accept phrases** follow D-2 literally: an exact match, or the reply begins with an accept phrase at a word boundary. So "yesterday" does not count as "yes". See Q10 for a risk.
21. **One correction per reply.** When a reply contains several correction keywords, the first that applies wins, in this order:
    1. remove a question (`sawal`/`सवाल`/`question` + a question number + `hatao`/`हटाओ`/`remove`);
    2. set the number (number keyword + a number token);
    3. set the date (date keyword or month name + a valid date);
    4. set the case (exactly one table row matched).

    Anything else gives `none` (D-7h). A case keyword that matches two rows, or a state keyword, also gives `none`.
22. **Chrome speech recognition** runs with `lang = "hi-IN"`, `continuous = true` and interim results on.
    - The text shown is the final text.
    - If Chrome ends recognition on its own while the button is still held, recognition is restarted and the parts are joined.
    - Error mapping:
      - `not-allowed`, `service-not-allowed` and `audio-capture` give the D-7a card;
      - every other error (`no-speech`, `network`, `aborted`, ...) is treated as an empty transcript, which gives the D-7b nudge.
23. **First press** (design §8 item 3). If the microphone permission is still "prompt", the press only requests permission and records nothing.
24. **No-Hindi-voice decision.** It is made on `voiceschanged` or on a non-empty `getVoices()`. If neither has happened 3 s after load, the app decides there is no `hi` voice. **(needs approval, Q11)**
25. **"key not set" appears only in M-I** (AC-8, D-15). The text is inserted by `app.js` only when M-I applies. It is never present in the static HTML, not even hidden.
26. **No browser storage, no cookies and no `console.log` of user text** (architecture §0.3 and §14).
27. **Test keys.** The automated tests generate the fake Wispr and Anthropic key values at run time with `crypto.randomUUID()`. No key-like value is written into any committed file. This keeps the AC-4 history search clean.
28. **.env.example** has empty or obviously fake placeholders, for example `ANTHROPIC_API_KEY=your-anthropic-key-here`. It never contains the `sk-ant-` prefix.
29. **README** (AC-45):
    - the live link is given as "not deployed" for now;
    - it states, per spec Assumption 6, that Siddharth dictated all his prompts, answers and instructions to Claude with Wispr Flow, and that Claude wrote the README and deck;
    - the deck statement is kept even though the deck is not part of this build, because AC-45 requires it.
30. **LLM mode is tested against a local stub of the Anthropic API,** never the real one. A real LLM-mode run needs Siddharth's key in his own `.env`, so it is for him or QA. Wispr Flow is likewise tested only against a stub (spec Assumption 5).

---

## 2. Files I intend to create

All of these are new; nothing existing is modified. The layout is architecture §15.

| File | Contents |
|---|---|
| `package.json` | `"type": "module"`, scripts `start` (`node server/index.js`) and `test` (`node --test test/`), no dependencies |
| `server/index.js` | http server, routing, 404 and 405, static files from `public/` with traversal refused, body limits, one log line per request, SIGTERM |
| `server/config.js` | environment reading; an empty or whitespace value counts as unset |
| `server/wispr.js` | `/api/transcribe`: WAV header check, Wispr Flow call, 20 s abort, error mapping |
| `server/llm.js` | `/api/llm`: tool schemas, Claude call, 14 s abort, tool-input validation |
| `server/ics.js` | `/api/reminder.ics`: Asia/Kolkata day 0, D-29 text, escaping, folding at 75 octets |
| `public/index.html` | S1, S2 and S3 as sections |
| `public/styles.css` | the design.md §3 tokens and layout |
| `public/app.js` | screens and states, hold button, Chrome recognition, MediaRecorder and WAV encoding, speechSynthesis (D-33 voice choice), fetch calls, copy, .ics link |
| `public/engine/authorities.js` | the D-5/D-18 table, the D-7e state keywords, the pension keyword |
| `public/engine/strings.js` | all fixed wording |
| `public/engine/extract.js` | rule-based facts, dates (D-30, D-32), numbers, "pata nahi", accept phrases, corrections, normalisation |
| `public/engine/dialogue.js` | the Session state machine (§4.3), grounding, LLM result merge, the D-31 line, the 15 s LLM timeout fallback |
| `public/engine/template.js` | D-1 rendering, the D-6 check, read-back sentences |
| `test/*.test.js` | `node:test` suites (section 4) |
| `test/stubs/*.js` | local Wispr Flow and Anthropic stub servers used by the tests |
| `Dockerfile`, `docker-compose.yml`, `.dockerignore` | architecture §13.1 |
| `.gitignore` | `.env`, plus `.DS_Store` if Q4 is approved |
| `.env.example` | the six variables in architecture §11, with placeholder values |
| `README.md` | AC-45 contents |

I will not change spec.md, design.md, architecture.md, docs/, CLAUDE.md, WORKFLOW.md or `.claude/`.

---

## 3. Local git commits

The spec says the work is committed locally throughout (Assumption 10). The plan:

1. **Start of BUILD.** Run `git init -b main` at `/Users/siddharthprakash/Desktop/RTI`. The branch is named explicitly because `init.defaultBranch` is not set. This is not done in PLAN mode. git user.name and user.email are already set globally, and I will not change any git config.
2. **First commit: `.gitignore` only.** `.env` is ignored before anything else can be committed.
3. **Baseline commit** on `main`: the approved planning files allowed by Q4, before any code. I will report its hash so the code reviewer can diff the build against it.
4. **Build branch.** All app work goes on `build/jawab`, branched from the baseline. The reviewer reads `git diff main...build/jawab`. It stays unmerged until Siddharth says otherwise.
5. **One commit per working unit** in §15, with the tests passing. The units are:
   - the table and strings;
   - the extractor;
   - the template and D-6;
   - the dialogue;
   - each server module;
   - the UI;
   - packaging;
   - the README.
6. **Staging and history.**
   - Files are staged by explicit path, never `git add -A` or `.`.
   - Before every commit I check that no `.env` is staged and grep the staged diff for key-like strings.
   - Fix rounds after QA or review are new commits. There is no amend, rebase or force.
7. **Nothing leaves this Mac.** No `git remote`, no push and no `gh`. The GitHub step is after this build and needs Siddharth's own login (AC-50).
8. **Commit messages** are short and imperative, and end with the attribution line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

---

## 4. How each acceptance criterion is covered

"Test" means an automated `node:test` test written for that criterion. "Manual" means I check it by hand in Chrome on http://localhost:3000, using the server started with `node server/index.js`. Microphone, speech recognition, speech synthesis and clipboard behaviour cannot be automated without adding a browser-automation dependency, and architecture §3 allows none. For those, I script the engine underneath, and I check the browser part by hand by injecting a fake `webkitSpeechRecognition` or `speechSynthesis` through the browser pane's JS console. Those checks are not committed tests.

| AC | Coverage |
|---|---|
| AC-1, AC-2 | Test: the server returns 200 for `/` with the hold button markup; the compose file maps `3000:3000` and has no `env_file`. **The `docker compose up` run itself cannot be done here** (Q2). |
| AC-3 | Test: every `process.env.X` read in `server/` appears in .env.example, with no key-like value |
| AC-4 | Test: .gitignore contains `.env`. The history search is a manual `git log -p` grep before handback. |
| AC-5 | Manual count, reported in the summary |
| AC-6, AC-7 | Test: the strings are present in index.html or strings.js; manual check on both screens |
| AC-8 | Test: no served file contains "key not set" outside the M-I code path; manual full no-key run |
| AC-9 | Manual: Chrome with `webkitSpeechRecognition` removed |
| AC-10, AC-11 | Manual (live microphone); the 120 s timer is checked with a shortened timer in the console |
| AC-12, AC-14 to AC-17 | Test (engine) |
| AC-13, AC-33 | Test for the prompt text in Devanagari; manual for the voice choice and the no-`hi`-voice notice |
| AC-18 to AC-22 | Test (engine: read-back sentences, accept, corrections, refusal, D-7h streak); manual for speaking |
| AC-23 | Test for the texts; manual for the clipboard |
| AC-24 to AC-29 | Test (template and D-6, output data) |
| AC-30 | Test: .ics structure, Asia/Kolkata date + 30, VALARM 03:30Z, CRLF, folding, D-29 text. **Importing into Google or Apple Calendar is for Siddharth or QA.** |
| AC-31, AC-32, AC-34 to AC-38 | Test (engine) for AC-32 and AC-34 to AC-38; manual for AC-31 (deny the microphone in Chrome) |
| AC-39 | Test against the Anthropic stub (canned tool_use replies). A real-key run is for Siddharth or QA. |
| AC-40 | Test: base URL pointed at a closed port, and at a stub that waits 20 s; the server 502 and the engine fallback |
| AC-41 | Test: random key values set; every static file and every API response is searched for them |
| AC-42, AC-43 | Test: Wispr stub checks the bearer header, 16 kHz mono 16-bit WAV and `language` `["hi","en"]`, and returns `text`. The stub's error gives 502. The engine switches to Chrome (`stt_engine`) in a manual check. |
| AC-44 | Test: captures server stdout during the stub runs and checks that no transcript or draft text appears |
| AC-45 | README written; checked by hand against the list |
| AC-46 to AC-50 | Not in this build (deck, video, live link, GitHub) |

---

## 5. Questions

### Blocking: I will not build these parts until answered

**Q1. `temperature: 0` would make every LLM call fail (architecture §9.5).**
- The Claude API reference says `claude-haiku-5-5` on `anthropic-version: 2023-06-01` returns HTTP 400 for any `temperature` other than 1.
- With temperature 0, every `/api/llm` call would fail and fall back to rule-based mode, so LLM mode would never actually run. AC-39 would fail.
- **Proposed:** leave `temperature` out of the request. Everything else in §9.5 stays as written.
- This changes architecture.md, so it needs the architect's or your approval. Until then I will build `server/llm.js` without the field only if you say yes.

**Q2. Docker is not installed on this Mac** (no docker, colima, podman or OrbStack).
- I can write the Dockerfile and docker-compose.yml, but neither I nor QA can run AC-1 or AC-2 here, or the §13.1 stub setup through Docker.
- Options:
  - (a) Siddharth installs Docker Desktop himself before QA. I will not install software.
  - (b) AC-1 and AC-2 are marked UNVERIFIABLE locally for now, and are checked when Docker is available or at deploy time.

  Which one?

**Q3. No rule says which spoken token is the application number in no-key mode.** D-32 covers dates only, and stories contain other digits ("3 mahine", "2026", "do baar").
- **Proposed** (mirrors D-32):
  - (a) A number token is a run of Latin or Devanagari digits and Latin letters, with `-` or `/` inside it, that has at least 5 digits and is not part of a recognised date. AC-20 uses 12345, which has 5 digits. A 4-digit year is never a number.
  - (b) In the story, or in an answer to a round that did not ask for the number, a token counts only if its sentence has a number cue: number / नंबर / संख्या / id / आईडी / claim / क्लेम / file / फ़ाइल / ppo / pran / urn / eid / acknowledgement / पावती / receipt / रसीद / account / खाता.
  - (c) If more than one token qualifies, none counts, and the number is asked for.
  - (d) In an answer to a round that asked for the number, the first token counts.
  - (e) In a correction, the number keyword plus the first token counts.
- Spoken number words such as "ek do teen" are not turned into digits. Chrome normally outputs digits.

**Q4. Which planning files get committed?** The repo will later be made public, which is irreversible (architecture §2). The candidates are spec.md, design.md, architecture.md, docs/, CLAUDE.md, WORKFLOW.md, `.claude/`, assumptions.md, and later qa-report.md and review.md.
- spec.md and architecture.md contain the literal text `sk-ant-`, in AC-4 and architecture §2. The AC-4 history search for `sk-ant-` will match them, although they hold no key.
- Several files contain this Mac's local paths, including the username, and the planning history.
- **Proposed:**
  - commit only the app files listed in section 2 to the baseline and the branch, and leave all planning files untracked (not ignored), so Siddharth can decide before the GitHub step;
  - add `.DS_Store` to .gitignore (one extra line beyond architecture §10).

  Yes, or which files should be committed?

### Need a yes/no on a proposed rule (I follow the proposal if this file is approved as is)

**Q5. AC-32 conflicts with AC-19 and with one-word answers.**
- architecture §4.3 runs the D-7b "fewer than 2 words" nudge first, in every phase.
- That would reject the one-word accept phrases "haan", "bilkul", "ok" and "yes", which AC-19 requires to work.
- It would also reject one-word answers such as "12345", "PF" or "March".
- **Proposed:**
  - an empty transcript gives the D-7b nudge in every phase;
  - a one-word transcript gives the D-7b nudge only in the story phase;
  - in the follow-up and read-back phases a one-word reply goes on to the normal steps (accept, correction or extraction).

**Q6. Chrome `hi-IN` writes most words in Devanagari,** for example "पीएफ", "इनकम टैक्स", "पोस्ट ऑफिस", "एप्लीकेशन" and "दो". Several D-5, D-2, D-7e and D-32 lists only have the Roman form. The demo would fail in no-key mode with real Chrome output. **Proposed:** add these Devanagari forms (and a few Roman spellings) to the existing lists. They add no new meaning.

- **Table keywords:**
  - pf: provident fund, ईपीएफ, ईपीएफओ, पी एफ, ईपीएस, प्रोविडेंट फंड
  - passport: as listed
  - itr: इनकम टैक्स, आईटीआर, रिफंड with टैक्स/इनकम टैक्स, income tax refund
  - civil_pension: सीपीएओ, पीपीओ, सरकारी पेंशन, central government pension, केंद्र सरकार की पेंशन
  - nps: नेशनल पेंशन, पीएफआरडीए
  - esi: ईएसआईसी
  - aadhaar: यूआईडीएआई
  - post: पोस्ट ऑफिस, डाक घर, स्पीड पोस्ट, मनी ऑर्डर
- **D-2 question numbers:** एक, दो, तीन, चार, and the Devanagari digits १–४. **D-2 removal words:** "हटा दो", "remove".
- **D-32 applied cues:** एप्लीकेशन, अप्लाई, सबमिट.
- **D-7e state keywords:** एफआईआर, बिजली, इलेक्ट्रिसिटी, नगर निगम, म्युनिसिपल.
- **D-7l:** "मालूम नहीं", "nahi pata", "नहीं पता".

**Q7. "FIR" (D-7e) clashes with the common Hinglish word "fir" ("then", "again").** For example, "fir bhi koi jawab nahi" would wrongly give the state-government message when no central keyword is present. **Proposed:** match "FIR" only in upper case, plus एफआईआर.

**Q8. D-32 (a) only checks words that come *after* a date** (se / से / since / tak / तक / from). English puts these words *before* the date. In AC-36's "My passport application has been stuck since March", "application" is an applied cue and "since" comes before March, so March would be taken as the date he applied. That date is not what he said. **Proposed:** a date immediately *preceded* by since / from / till / until also never counts. The Hindi postpositions keep the "followed by" rule.

**Q9. Answers to the special rounds.**
- **Pension round.** "केंद्र सरकार की नौकरी वाली पेंशन" does not match the civil_pension keyword "केंद्र सरकार पेंशन". **Proposed:** in an answer to the pension round only, these words choose the option:
  - pf: pf, eps, पीएफ, ईपीएस
  - civil_pension: kendra sarkar, central government, sarkari, केंद्र सरकार, सरकारी
  - nps: nps, एनपीएस
- **Two-case round.** **Proposed:** if exactly one of the named candidates matches, choose it. Otherwise the case stays missing.
- **Three or more rows in the story.** The D-7g wording says "दो मामले" (two cases). **Proposed:** name the first two in D-18 order. The others can be done with "Start again".

**Q10. D-2 "begins with" accepts replies that change their mind.** "haan, number badlo 12345" and "बिल्कुल नहीं" ("absolutely not") both begin with an accept phrase, so both go straight to the output screen. **Proposed:** follow D-2 as written and report it to the product manager. Say if you want it changed instead.

**Q11. If the browser never loads its voice list,** the no-Hindi-voice notice (D-7c) would never be decided. **Proposed:** decide "no `hi` voice" 3 s after page load if the list is still empty and `voiceschanged` has not fired.

---

## 6. Noticed, not acting on

1. **Forced `tool_choice` and other models.** architecture §9.5 forces the tool. This works on `claude-haiku-5-5`, but returns 400 on `claude-opus-5-5` and `claude-sonnet-5-5`. If `ANTHROPIC_MODEL` is set to either of them, every LLM call would fail and fall back to rule-based mode. I am reporting this, not changing it.
2. **No separate "phase" field for the LLM** (architecture §9.5). The `extract` request context has no field saying whether this is the story or an answer to a round. The system prompt relies on "when the context says the date was just asked for". I plan to send the existing Session `last_asked` list as `context.last_asked`, empty for the story. This adds one field to the documented request shape. **Approval of this file covers it; otherwise say no and I will leave it out.**
3. **AC-30 calendar import** into Google or Apple Calendar needs a real calendar account. QA or Siddharth does that check.
4. **No API rate limiting** (Open question 6) and **unreviewed Hindi wording** (Open question 7). These stay with Siddharth, as in spec.md.

---

## 28 Nov change: plan

Written in PLAN mode on 28 Nov 2026, with Siddharth away overnight. No code was written. The plan covers spec.md §3.7, AC-51 to AC-81 and the changed AC-7, AC-24 and AC-54. Sources are D-34 to D-40, the design.md sections changed on 28 Nov, architecture.md §17 and §18, and the existing code on branch `build/jawab` (39 tests pass). The work is split into three build tasks. Each one is done by a fresh developer agent, in order. The builder of each task reads only this section, the documents listed under that task, and the files it touches.

### A. Assumptions shared by all three tasks

1. **Order and the cut rule (D-34).** The tasks run in the order T1, T2, T3. Each task ends with `npm test` fully green and one local commit. Pushing is not part of these tasks. If time runs out, the My RTIs part of T3 is dropped first, then T2. T1 is never dropped.
2. **The privacy line and README are never dropped once T2 has shipped.** T3 has two parts. T3a is My RTIs (P3) and may be cut. T3b is the D-40 privacy line and README, and it is always done when T2 or T3a has shipped. With T3a cut, T3b uses the "D-38 only" {X} wording. The main session put both parts in T3, and D-40 and AC-79 require the line whenever P2 ships, so this is the reading the documents support.
3. **No new wording.** Every string comes word for word from D-17, D-27, D-33 and D-36 to D-40, or from design.md. New strings go in `public/engine/strings.js` (architecture §15).
4. **Stack.** The stack is unchanged: vanilla JS ES modules, one CSS file, no CDN, and node:test with no new dependencies. No server file changes. `storage.js` is served by the existing `/engine/[a-z]+.js` rule (architecture §17.4).
5. **Tests.** Tests cover the acceptance criteria only, and each test title starts with its AC number. Browser-only behaviour is tested through pure exported functions and static checks of the served files. Anything that needs a real browser (AC-57, AC-58, and the speech and clipboard parts of AC-68, AC-71, AC-74 and AC-77) is left to QA. Each task's list says which.
6. **The AC-54 strip position is already settled.** AC-54 and D-36 now say the strip goes "below the D-27 line" (design N-1). The bracketed note in design.md §4.1 asking for that wording change is out of date. The builder follows AC-54 as it now reads.
7. **design.md wins on layout details** that D-35 and D-36 leave open: the 160 px hold button, the 8 px bar padding, the 40 px mic icon, the type sizes 24/20/18/16 and the next-step line under the heading on S1 step 1 (N-2).

### B. T1, priority 1: colour, tracker, headings, strip, summary card, the fixed bottom bar

**Read only:** spec.md AC-51 to AC-60. decisions.md D-35, D-36 and D-37. design.md §1 (main flow only), §3 (3.1 to 3.4), §4.1, §4.2, §4.3, §4.3A, §5, §6.1, §6.2 items 0 to 2A, §6.3 (not the [P2]/[P3] rows), §7, §8 and §10 N-1, N-2 and N-10 to N-16. architecture.md §15 only. T1 adds no storage. **Ignore every element marked [P2] or [P3].**

**Assumptions**
- T1-1. The fixed bottom bar already exists (`.bottom-bar`, `position: fixed`) in S1 and S2. T1 restyles it to design §3.2 (8 px padding, 160 px circle, label, about 240 px high), changes `.hold` from 176 px to 160 px and the pulse from 160 to 208 px, and changes the mic SVG from 48 to 40 px. It also sets the scrolling content's bottom padding to the bar height plus 16 px.
- T1-2. **How the tracker step is worked out.** Steps 1, 2, 3 and 5 come from `session.phase`, through a new pure function: story → 1, followup → 2, readback → 3, no_draft → 2, output → 5. Two steps depend on what the user does, so `app.js` sets them:
  - step 4 is set from a hold-button press while the phase is readback until the reply's view is presented;
  - step 6 is set when `#ics` is clicked.

  A D-7 nudge or blocked state keeps the current step (D-36). M-I shows step 1.
- T1-3. The tracker, heading, explanation and next-step blocks are added to `#s1`, `#s2` and `#s3` in `index.html` and filled by `app.js`. The D-27 line stays in `#prompt-area` on S1 step 1, as it is now.
- T1-4. **Summary card values** come from `buildOutput`, so they are the same values as in the RTI texts (AC-55):
  - case: `label_hi` / `label_en`;
  - goes to: `public_authority`, `ministry_department`;
  - number: `session.number` or Not given;
  - date: `formatDate(session.date)` `.hi` and `.en`, or Not given;
  - fee: "₹10 / Rs 10".
- T1-5. **Old tokens.** `--accent`, `--accent-tint`, `--line` and `--disabled-bg` are replaced by the D-35 properties (design §3.1, assumption 1). Every rule that uses them is pointed at the D-35 role that design names.
- T1-6. **Contrast.** If the T1 contrast test (below) finds a pair under 4.5:1, the builder darkens that foreground and records the new value in design.md §3.1, as D-35 allows. That is the only design.md edit allowed, because D-35 tells the developer to make it.

**Files and functions**
- `public/styles.css`:
  - `:root`: the D-35 properties `--bg`, `--surface`, `--text`, `--text-muted`, `--primary`, `--info`, `--speaking`, `--thinking`, `--disabled`, `--success`, `--warning` and `--error`, plus the fill and border colours D-35 names, and `--fs-heading`, `--fs-prompt`, `--fs-body` and `--fs-small`;
  - `.hold[data-state=…]` set to `--primary`, `--info`, `--thinking`, `--speaking` and `--disabled`;
  - `.bottom-bar`, `.status.yes` / `.status.no`, `.error-list`, `.card.message` (`--error`), and the AC-21 refusal as a `--warning` card;
  - new classes: top bar, tracker (`done`, `current` and `upcoming` segments), heading block, next-step callout, strip, summary card, the Not-given chip.
- `public/index.html`:
  - `#s1`, `#s2` and `#s3`: the top bar replaces `header h1`; add the tracker, heading, explanation and next-step containers;
  - S1: the strip, with three inline SVG icons;
  - S3: `#summary` above `#text-hi`.

  The existing ids stay as they are.
- `public/engine/strings.js`: the D-36 step names, the headings, explanation and next-step lines (including the D-7a and D-7i overrides), the strip items, and the D-37 labels "सारांश / Summary", case, goes to, date applied, fee, Not given and "₹10 / Rs 10".
- `public/engine/dialogue.js`: a new export `trackerStep(phase)`.
- `public/engine/template.js`: `buildOutput` adds a `summary` field with five rows. Nothing else in it changes.
- `public/app.js`:
  - new `renderFrame(screenId, step, kind)` for the tracker, heading, explanation and next-step line;
  - `renderMain`, `showBlocked` (next-step override for 'mic' and 'nostt'), `renderNoDraft` and `renderOutput` (summary card, step 5) call it;
  - `onPress` sets step 4 in readback;
  - `#ics` gets a click handler that sets step 6 and the step-6 next-step line;
  - `startAgain` goes back to step 1;
  - the strip shows only in step 1 states (N-1).

**New tests (`test/rework.test.js`)**
- AC-51: each of `#s1`, `#s2` and `#s3` in `index.html` has the tracker container. `strings.js` holds the six D-36 names. The step text built for n = 1 to 6 is "चरण {n} / 6: {name_hi}" and "Step {n} of 6: {name_en}". The tracker classes for done, current and upcoming give different content (a tick versus a number), not only different colours.
- AC-52: `trackerStep` maps story → 1, followup (including the pension and two-case prompts, driven through `handleTranscript`) → 2, no_draft for D-7d and D-7e → 2, readback → 3, and output → 5. A D-7b nudge in followup keeps step 2. Steps 4 and 6 are UI events and are left to QA.
- AC-53: every D-36 heading, explanation and next-step line, and both overrides, appear word for word in `strings.js`.
- AC-54: in `#s1`, the strip comes after the D-27 container and has three items and three `<svg>` elements. The strip is not in `#s2` or `#s3`. The strip strings never reach `view.speak` in any view of a full run.
- AC-55: `buildOutput(...).summary` has five rows with the given values, Not given when the number or date is missing, and "₹10 / Rs 10". Its number and date strings appear in `out.hi` and `out.en`.
- AC-56: `styles.css` `:root` defines every D-35 property with its D-35 value (or the value recorded in design.md). The hold states use the stated properties, and the yes, no, Not-given and message rules use `--success`, `--warning` and `--error`.
- AC-57 (partial): a WCAG contrast function computes every D-35 text and background pair named in design §3.1 and asserts at least 4.5:1. The full check, on every screen, is left to QA.
- AC-59: `index.html`, `styles.css`, `app.js` and `engine/*.js` contain no `http(s)://` or `//host` origin in `<link>`, `<script>`, `@import`, `url()` or font rules.
- AC-60: the whole existing suite stays green.
- AC-58 (360 px) and AC-57 (full) are left to QA.

**K2. Known issue: D-2's "begins with" rule accepts "बिल्कुल नहीं" ("absolutely not") as a yes (done in T1, `public/engine/extract.js`)**
1. **Reproduce first.** Add a failing test, "D-2: 'बिल्कुल नहीं' is not an accept": `isAccept('बिल्कुल नहीं') === false`, and the same for "bilkul nahi" and "theek hai nahi". Also assert that `handleTranscript` in readback with "बिल्कुल नहीं" returns the D-7h nudge and not the output screen. Run it and record the failure.
2. **Fix** in `isAccept` only. A phrase match at position 0 is rejected when the next word is a negation: नहीं, nahi, nahin, not, no, मत or mat. The reply then follows the existing correction path and gets D-7h.
3. **Re-run** the test. Then confirm that the existing accept tests ("theek hai", "haan", "ok") still pass.

   **Assumption:** this goes beyond D-2's literal "begins with" rule. It is done because the main session listed it as a fix item. "haan, number badlo 12345" is not touched. docs/decisions.md D-2 needs a matching product-manager note. I do not edit it.

### C. T2, priority 2: my details

**Read only:** spec.md AC-61 to AC-71 and the changed AC-24. decisions.md D-38 and D-7 (b, f, l). design.md §1A, §3.2, the "[P2] [P3] buttons" paragraph in §4.1, §6.2 item 2B, the "[P2] Just saved details" row of §6.3, §6A (all), §7 "Small screens", and §10 N-3 to N-7 and N-14. architecture.md §17.1 (the `jawab.details` row and `StoredDetails`), §17.3, §17.4, §17.5, §17.6 and §18 items 2, 3, 4, 7 and 10.

**Assumptions**
- T2-1. **Storage module.** `storage.js` is created in T2 with the details operations only. T3 adds the entry operations. The store is a parameter that defaults to `globalThis.localStorage`, read inside `try`. Writes return `true` or `false` and never throw (architecture §17.3 and §17.4).
- T2-2. **Cleaning functions.** The D-38 cleaning functions go in `extract.js`, which is the rule-based module in architecture §15. Skips use the existing D-7l matcher, `isDontKnow` in `extract.js`. D-7b and D-7f use the existing `wordCount` and `hasOtherScript`. Details capture never calls `/api/llm` (D-38).
- T2-3. **Capture state.** The capture state for the details screen (current field, captured values, where the user came from) lives in `app.js` as page memory. It is not part of `Session`, so "Start again" does not touch it (D-40).
- T2-4. **Back.** The "वापस / Back" string ships with P2 even if P3 is cut. D-38 now lists it (N-5).
- T2-5. **The privacy line is not changed in T2.** That is T3b. The T2 commit can show the D-33 line for a moment, but nothing is deployed between tasks.

**Files and functions**
- New `public/engine/storage.js`: `loadDetails(store)`, `saveDetails(details, store)` and `deleteDetails(store)`, using the key `jawab.details` and the value `{ v: 1, name, address, phone }`. A bad or unknown value counts as absent (§17.1).
- `public/engine/extract.js`: new `cleanName(text)`, `cleanAddress(text)` and `cleanMobile(text)`. Each returns the cleaned value, or `null` with a reason ('short' or 'mobile').
- `public/engine/strings.js`:
  - the D-38 heading, explanation, next-step line and three prompts;
  - the labels Name, Address and Mobile, and Skipped, Speak again, Save, Saved, Delete my details, Confirm delete and Back;
  - "Add my details to the RTI", the mobile message and the storage-failure message;
  - the block words "भवदीय," / "आवेदक:" / "नाम:" / "पता:" / "मोबाइल:" and "Yours faithfully," / "Applicant:" / "Name:" / "Address:" / "Mobile:".
- `public/engine/template.js`:
  - `renderDraft(session, details)`, `readyCheck(session, details)` and `buildOutput(session, details)`. When details are given, the block is appended after a blank line, with no line for a null field, and check 4 counts it;
  - `hasBlank` is the K1 fix, below.

  `readbackScript` is unchanged.
- `public/engine/dialogue.js`: `handleTranscript` reads `options.details` and passes it to `mainView` → `renderDraft`, and to `buildOutput` in `handleReadback`.
- `public/index.html`: a new `#s4` section (no tracker), and the "My details" button in `#s1`. On S3, the "Add my details to the RTI" button and the Saved banner.
- `public/styles.css`: the review card, the confirm-delete `--warning` style, and the button row. Only the classes the new elements need.
- `public/app.js`:
  - `page.details`, loaded in `init`;
  - `showScreen` includes `s4`;
  - new `openDetails(from)`, `renderDetailsCapture(field)`, `renderDetailsReview()`, `onDetailsTranscript(text)`, `saveDetailsClick()` and `deleteDetailsClick()`;
  - `onRelease` routes the transcript to the details handler while S4 is in capture;
  - `handleTranscript` is called with `details: page.details`;
  - after Save from S3, it re-runs `buildOutput(session, page.details)` and `renderOutput`.

**New tests (`test/details.test.js`, with a fake store and a throwing store)**
- AC-61: `#s1` has the My details button, and S3 has the Add-my-details button. `#s4` has no tracker container.
- AC-62: the prompt, label and button strings are word for word in `strings.js`. The D-7l phrase "pata nahi" is detected as a skip. A save attempt with all three fields null is refused (`saveDetails` is not called, and the review's Save is disabled). The order of the screens is checked by QA.
- AC-63: `cleanMobile` gives `9876543210` for "98765 43210", "+91 98765 43210", "098765 43210" and "९८७६५ ४३२१०", and gives the mobile reason for "98765".
- AC-64: `cleanName` turns "मेरा नाम रमेश कुमार है" into "रमेश कुमार" and "my name is Ramesh Kumar" into "Ramesh Kumar". `cleanAddress` returns the short reason for a one-word address.
- AC-65: `saveDetails` then `loadDetails` with the same fake store gives back the same values. `buildOutput(s, loaded)` texts contain them.
- AC-66: with details, both texts end in "\n\n" + the block. A skipped field's line is absent. The values are byte-equal to the saved ones, so a Devanagari name appears unchanged in English. An over-long address makes check 4 fail.
- AC-67: `buildOutput(s, null)` and then `buildOutput(s, details)` give texts with the block, and `ready` and `failedChecks` are recomputed.
- AC-68: in a full `handleTranscript` run with `options.details`, including read-back and a correction, no `view.speak` entry contains the name, address or phone.
- AC-69: in a full run in LLM mode with a recording `llm` stub, no stub argument (task, transcript or context) contains the block or the details values. A static check finds that `app.js` sends `/api/llm` only `{ task, transcript, context }`. Server logs are left to QA, and the existing server tests already show that bodies are not logged.
- AC-70: `deleteDetails` removes the key. After that, `loadDetails` returns null and `buildOutput` has no block. The confirm wording is in `strings.js`. The past-RTIs note is tested in T3.
- AC-71: with a throwing store, `saveDetails` returns false and does not throw, and `buildOutput(s, details)` still contains the block. The on-screen message is checked by QA.

**K1. Known issue: an address containing "nullah" fails D-6 check 3 (`public/engine/template.js`, architecture §18 item 10)**
1. **Reproduce first.** Add a failing test: details with the address "Gali 4, near nullah, Delhi 110006" make `readyCheck(s, details).failed` include 3. Run it and record the failure. It can only be reproduced once `renderDraft` takes details, so write the test straight after the T2 template change.
2. **Fix.** Check for blanks in the template text only, before the block is appended: the existing `/[{}]|undefined|null/` runs on the D-1 part. The block lines are built only from non-null saved strings, so the block cannot contain a template blank. **Assumption:** this is the smallest fix that keeps check 3's meaning. The other option, matching `\bnull\b`, would still fail an address containing the word "null".
3. **Re-run** the test. Then confirm that the existing check-3 test still passes.

**K3. Known issue: existing tests that assert the original AC-24 (`test/template.test.js`, "AC-24: no name, address, phone number or signature block")**
1. **Reproduce first.** After the T2 template change, run that test's assertions against `buildOutput(s, details)` with saved details. They fail. This shows the test encodes the original, unconditional AC-24, while the changed AC-24 applies only when no details are saved. Record the failure.
2. **Fix.** Retitle the test "AC-24 (changed 28 Nov): no details saved, no block", and make it call `buildOutput(s, null)` explicitly. The assertions stay the same. The saved-details case is covered by the AC-66 test, as the changed AC-24 says.
3. **Re-run** the test. No other existing test asserts the original AC-24 (checked with grep). The original-AC-7 test is handled in T3b.

### D. T3, priority 3: My RTIs (T3a), plus the privacy line and README (T3b)

**Read only:** spec.md AC-72 to AC-81 and the changed AC-7. decisions.md D-39 and D-40. design.md §1B, §4.1 "[P2] [P3] buttons", §4.2 item 3, §6.2 item 2C, the "[P3] Save failure" row of §6.3, the [P3] past-RTIs note in §6A.2, §6B (all), and §10 N-8, N-9 and N-14. architecture.md §17 (all) and §18 items 1, 2 and 4 to 8.

**Assumptions**
- T3-1. **Dates.** `created` is today in Asia/Kolkata as YYYY-MM-DD, computed with `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`. The appeal date is `created` + 30 calendar days, shown as DD-MM-YYYY. These pure helpers go in `storage.js`, which "imports nothing" (§17.4), and take `now` as a parameter so they can be tested.
- T3-2. **Saving an entry.** The entry is saved in the S3 render path the first time an accepted draft reaches S3. `session.rti_entry_id` is generated with `crypto.randomUUID()` when it is null. Each later save is an upsert that keeps `id` and `created` (§17.5).
- T3-3. **If T2 was cut:** skip the AC-72 details-update test, the AC-70 note and the D-38 {X} parts. With T2 shipped, the {X} wording is "D-38 and D-39". If T3a is cut and T2 shipped, only T3b runs, with "D-38 only".
- T3-4. **README.** The README privacy paragraph (README.md line 44, "Jawab saves nothing…") is rewritten to D-40. The deck is not in this repo, so its part of AC-80 is left to Siddharth.

**Files and functions**
- T3a:
  - `public/engine/storage.js`: `listEntries(store)`, `upsertEntry(entry, store)` (re-reads before it writes; a new entry goes in at index 0), `deleteEntry(id, store)`, `deleteAllEntries(store)`, `todayKolkata(now)`, `addDays(ymd, n)` and `toDmy(ymd)`. The key is `jawab.rtis` and the value is `{ v: 1, entries }`.
  - `public/engine/dialogue.js`: `newSession` gains `rti_entry_id: null`.
  - `public/engine/strings.js`: the D-39 strings and the D-38 past-RTIs note.
  - `public/index.html`: the "My RTIs ({n})" button in `#s1`, the new `#s5` and `#s6` sections, and the save-failure card on S3.
  - `public/styles.css`: the row card (with its `--primary` left bar) and the list.
  - `public/app.js`:
    - `saveCurrentEntry(o)`, called from `renderOutput` and after Save of details from S3;
    - `renderList()`, `openEntry(id)` and the delete and confirm handlers;
    - the n count refreshed on M-0;
    - `showScreen` includes `s5` and `s6`;
    - the past-RTIs note shown on S4.
- T3b:
  - `public/engine/strings.js`: `privacy` becomes the D-40 line with the {X} for what shipped. The D-33 string is removed from every served file (AC-79).
  - `README.md`: the privacy paragraph and a "What is stored" part that covers the four points of D-40 and AC-80.
  - `test/packaging.test.js`: the AC-7 test, below.

**New tests (`test/myrtis.test.js`, with fake and throwing stores)**
- AC-72: `upsertEntry` stores exactly the D-39 fields and nothing else, with no transcript key. The texts equal `buildOutput` `hi` and `en`. A second upsert with the same id and the block-added texts updates that one entry, and the count stays 1 (only if T2 shipped). A failed first write followed by a successful one gives one entry.
- AC-73: `listEntries` is newest first. `toDmy`, and `addDays(created, 30)` across a month and a year end (for example 2026-12-15 → 2027-01-14), give the right dates. The empty message and the browser-only line are in `strings.js`. The count n equals `listEntries().length`.
- AC-74: an entry's stored `hi` and `en` are returned byte-equal for copying. The clipboard itself is checked by QA.
- AC-75: `deleteEntry` and `deleteAllEntries` remove from the store, so a re-read shows them gone. The confirm wording is in `strings.js`.
- AC-76: entries in the fake store survive a re-load. `startAgain`'s `newSession()` touches no storage. A static check finds that `app.js` `startAgain` calls no storage function.
- AC-77: with a throwing store, `upsertEntry` returns false and does not throw. The message string is in `strings.js`.
- AC-78: a static check finds that `storage.js` has no `fetch` or `XMLHttpRequest`. A full LLM-mode run with a recording stub shows that the stub never receives an entry's text.
- AC-79 (T3b): `strings.js` holds the D-40 line with the correct {X}. No file under `public/` contains "saves nothing" or "कुछ भी सेव नहीं करता".
- AC-80 (T3b): README.md names the shipped priorities, `localStorage`, "never on a server", the delete buttons or clearing site data, and speech-to-text. It does not contain "saves nothing".
- AC-81 (T3b): the D-38 explanation is in `#s4`'s strings (a), and the D-39 line is in `#s5`'s strings (b), each only for what shipped.

**Existing AC-7 test (same kind of issue as K3, done in T3b).** `test/packaging.test.js` "AC-6, AC-7…" asserts that the D-33 "Jawab saves nothing…" string is in `strings.js`. That is the original AC-7.
1. **Reproduce.** Change the privacy string to D-40 and run the test. It fails. Record that.
2. **Fix.** Change only that assertion: under the changed AC-7, it checks for the D-40 line.
3. **Re-run** the test.

### E. Questions

None of these block the build. Each is decided above and recorded as an assumption.
1. K2 goes beyond D-2's literal "begins with" rule, because the main session listed it as a fix. The product manager should add a note to D-2 (A, K2).
2. The privacy line and README are treated as never dropped once P2 ships (A-2).
3. The AC-80 deck check is outside this repo (T3-4).

### F. Noticed, not acting on

1. The design.md §4.1 note saying AC-54 needs rewording is out of date. AC-54 and D-36 were already amended.
2. design.md §4.3A row M-WE says D-36 gives no next-step override. That is correct; T1 keeps that screen's own line.

## 29 Nov change: plan

Plan approval was delegated to the main session (deadline 30 Nov). Scope: the P1 items only (D-41): AC-82 to AC-92, AC-94 and AC-96, and the changed AC-9, 10, 11, 23, 28, 29, 31, 62, 66, 69 and 80. P2 (AC-93 case and accept buttons, AC-95 keep-ready line) was built later, in 7b9a8ae.

### A. Assumptions

1. **No `lang` hint exists.** Checked: the `/api/llm` body is `{ task, transcript, context }` (app.js `callLlm`), `/api/transcribe` gets a raw WAV, and server/wispr.js always sends `language: ['hi','en']`. So, unlike the architecture §17 `jawab.lang` row, no hint is added. The choice stays in the browser, and `server/` is not changed.
2. **D-50 overrides stale design.md text.** design.md §0 item 6, §4.2 item 6, §4.3A and A-2 say next-step lines are spoken in English. §4.4.4 and O-2 say the English read-back has no lead-in. D-50 and AC-96 settle both: next-step lines are never spoken, and the English read-back speaks "Question {n}:" before each question. Everything else in the English mode follows design.md.
3. **English read-back** speaks the English halves of `readbackScript` (facts, the questions header, "Question {n}: …", the closing line). It never speaks `renderDraft().en`, so the applicant block is never spoken (AC-68). The read-back draft card shows the English draft when English is chosen.
4. **Default language for speech** is Hindi when none is chosen, which is the current behaviour. The speak button stays disabled until a language is chosen (D-42), on the main screen and on details capture (O-3). Typing needs only the D-44 answer (D-44, D-46).
5. **Voices.** Hindi: as now. English: the first voice whose lang is en-IN, else the first that starts with "en". With English and no English voice, nothing is spoken. The D-7c notice shows only with Hindi (or no choice) and no `hi` voice (O-1).
6. **D-44 "No"** puts `number` in `not_given` at the start of the run. The existing code then never asks for or takes a number, and the read-back "number badlo" correction still sets one. "Yes" removes it again if the answer is changed before the story.
7. **D-45 tap.** A tap marks the fact not given, records the button label as an answer, and shows nothing new and speaks nothing. If every fact asked in the round is then resolved (the case is resolved only by being matched), the app moves on as after a spoken answer: read-back is shown and spoken as usual. Edge case: if a pension or two-case round asked case + number + date and both buttons are tapped, the round stays open until the case is given. D-45 does not cover this.
8. **A-6 nudges.** After a D-7b, D-7f or D-7k nudge in a follow-up round, the interrupted question is shown again under the nudge card (not spoken), through a new view field. `promptPairs` and `speak` keep their current shapes.
9. **D-48 digits** are converted to 0–9 before the name and address character check, so a Devanagari digit alone never drops a field. Only the English text changes.
10. **Check 6** in the failed list shows "RTI Online के अक्षर" over "RTI Online characters" followed by the characters, separated by spaces (design 6.2 item 1.6). The D-48 "change these characters" line sits under the list, in the same card.
11. **Typing while blocked** (M-MIC, M-I, M-WE). The message card stays and the speak button stays disabled, but each typed answer is handled and its next prompt is rendered under the card, so the flow can finish by typing (AC-9, AC-31, AC-88).
12. **Panel data** (has-number answer, story transcript, answers list, the question last asked) is held in `Session`, so "Start again" (`newSession`) empties it and nothing is stored.
13. **Layout.** The speak bar is moved in the DOM: in the setup state it sits after the type box (static, A-3). On steps 2 to 4 it sits in the left column after the next-step line, fixed below 768 px and static from 768 px (A-4). The single type box is moved the same way between S1 step 1, S1 steps 2 to 4, and S4 capture.
14. **Recorder.** Tap to talk uses `click` on `#hold`, and the window pointerup listeners are removed. Recognition `lang` is `hi-IN` or `en-IN` from the choice. When Chrome ends recognition on its own, any interim text is kept as final before it restarts (AC-83).
15. **Reachability.** app.js cannot be imported in node, and architecture §15 keeps the recorder there. So AC-82 (recognition lang), AC-83 and the DOM parts of AC-85, AC-88 and AC-92 are reproduced by exact browser steps on a port other than 3000, with `webkitSpeechRecognition` stubbed. Static checks cover what they can.

### B. Files and functions to touch

- `public/engine/strings.js`: D-43 labels and lines (`holdReady`, `holdListening`, `holdSpeaking`, `FRAMES.*.next`, `nextMic`, `nextNoStt`, `strip1`, `detailsNext`, plus a new setup line); `QUESTIONS.en[3]` (D-48); `filingSteps` (8 D-48 steps); `CHECK_NAMES[6]`; new D-42, D-44, D-45, D-46, D-47 and D-48 strings.
- `public/engine/template.js`: `renderDraft` (English digits, name and address left out of the English block), a new exported `rtiOnlineBadChars`, `readyCheck` (check 6), `readbackScript(session, lang)`, `buildOutput` (check-6 entry and line, left-out messages).
- `public/engine/dialogue.js`: `newSession` (has_number, story, answers, last prompt), new `setHasNumber`, `dontHave`, `dontHaveButtons` and `casePanel`, the `lang` option for spoken lines, and the `handleFacts` tail shared with `dontHave`.
- `public/engine/storage.js`: `loadLang` and `saveLang` (`jawab.lang`).
- `public/app.js`: the choice groups, setup gating, tap to talk, recorder lang and interim keep, the type box, don't-have buttons, the panel, English display and voice, the output and entry order with the D-48 lines, and the details English-letters line.
- `public/index.html` and `public/styles.css`: the new elements, the two-column layout, the choice, type box, panel and en-first styles, and the hold aria-label.
- `README.md`: one line saying the language choice is stored in `localStorage` (AC-80). `S.privacy` is not changed (AC-79).
- Tests: a new `test/change29.test.js`. Existing assertions on the replaced wording are updated after they are seen to fail (`rework.test.js` AC-53 and AC-54, `server.test.js` hold aria-label, `template.test.js` AC-28).

### C. Tests mapped to ACs (node:test; B = browser steps)

| AC | Test |
|---|---|
| AC-82 | `loadLang`/`saveLang` with fake and throwing stores; group wording in strings; static: no fixed `'hi-IN'` in app.js. B: lang `hi-IN`/`en-IN` at `start()`, tick, `aria-pressed`, reload. |
| AC-83, AC-10, AC-11 | D-43 labels word for word. B: tap, 5 s gap, self-end resumes, 120 s timer kept. |
| AC-84 | D-43 lines word for word; no served file contains the five banned phrases. |
| AC-85 | wording; `newSession().has_number === null`. B: disabled until chosen. |
| AC-86 | engine run with "No": date-only prompt, 55555 not taken, no number part, summary Not given, "number badlo" sets 12345. |
| AC-87 | engine: the two button labels, both taps go to read-back, output Ready Yes with both under Not given, not asked again, Tamil keeps the buttons, pension round shows them. |
| AC-88, AC-9, AC-31 | wording; typed one-word story D-7b and Tamil D-7f through `handleTranscript`. B: mic denied, typed run. |
| AC-89, AC-66 | template: allowed-set regex, "Citizens Charter", "12345", English block without name or address, Hindi block with both, left-out messages, D-48 details line in strings. Guard: all eight base English texts pass. |
| AC-90, AC-23 | index.html order and D-48 lines on S3 and S6. |
| AC-91, AC-29 | `readyCheck` with "#": check 6 fails and lists "#"; Hindi-only characters never fail it. |
| AC-92 | `casePanel` rows and their updates; no storage. B: 1280 px and 360 px layout. |
| AC-96 | engine with `lang: 'en'`: follow-up, nudge, no-draft and read-back spoken in English, with "Question {n}:". |
| AC-28 | eight steps word for word. |
| AC-62, AC-69 | typed details go only to `onDetailsTranscript` (static check). |
| AC-80 | README names the language choice and `localStorage`. |
| AC-94 | full `npm test`. |

### D. Questions

None blocking. Assumptions 1, 2, 7 and 11 are readings of gaps or conflicts and are reported back.

## 30 Nov change: plan

Sources: spec.md §3.9, AC-106 to AC-130; decisions.md D-60 to D-68 (D-67 and D-68 override earlier wording); design.md §11; architecture.md §19; research.md "Sarvam AI API check" and "Live check".

### A. Assumptions

1. **Splitting (D-68 Q-S1 overrides architecture §19.3).** n = ceil(pcmBytes / 928000) equal pieces on sample boundaries, transcribed in parallel, joined in order with one space; an empty piece is skipped; any HTTP error, timeout, network error or bad JSON fails the whole request (502 `stt_failed`).
2. **All pieces empty (D-68 Q-S1 vs AC-120).** D-68 says the result is the empty transcript, shown as D-7b. AC-120 says empty text gives an error status. D-68 is the later decision and says it overrides D-64, so `/api/transcribe` returns 200 `{ text: "" }` and the browser shows D-7b. Reported back.
3. **Browser timeout on the server path** is 35 s (one 30 s provider call, pieces in parallel, plus 5 s), not architecture's sequential formula, which D-68 made obsolete. Wispr keeps 25 s.
4. **Sarvam base URL** is a code constant `https://api.sarvam.ai` in `ServerConfig.sarvamBaseUrl`; tests override it through the config object (`startApp(env, overrides)`), no new variable (D-68 Q-S3).
5. **.env.example** has `STT_PROVIDER=sarvam` and an empty `STT_API_KEY=` (D-68 Q-S6 overrides §19.1).
6. **TTS speaker** `priya` for both languages (D-68 Q-S2), `bulbul:v3`, `speech_sample_rate` 22050, `output_audio_codec` wav, text limit 2500 (parameter), 9 s server deadline, 10 s browser wait, response `audio/wav` with `Cache-Control: no-store`. The en-IN live call confirms the speaker; `ritu` is used only if it fails.
7. **TTS fallback** needs a browser voice as before; with no browser voice the fallback speaks nothing (existing rule). With `tts: true` the D-7c notice is hidden (D-67 Q-16) and speaking does not need a browser voice.
8. **Vercel (D-68 Q-S5).** `maxDuration` 60 for `api/transcribe.js` and `api/speak.js`; 20 for `api/llm.js` (architecture §19.10). `engines.node` becomes `"24.x"` (§19.10 table). Dockerfile is not changed.
9. **Client tests** follow the existing pattern: pure functions in `public/engine/` are unit-tested, and `public/app.js` wiring is checked by source-text assertions. There is no browser in `npm test`; the desktop-Chrome parts of AC-119, AC-126 to AC-128 need a manual check.
10. **Existing test `test/wispr.test.js` AC-42** compares `/api/config` to `{ wispr, llm }`; it is updated to include `stt: false, tts: false`, because AC-118/AC-125 change that body.

### B. Task order and files

1. **Change B (Sarvam STT):** `server/sarvam.js` (new), `server/config.js`, `server/index.js`, `public/app.js`, `public/engine/strings.js` (privacy line substitution), `.env.example`, `docker-compose.yml`, `README.md`, `test/helpers.js` (raw stub body, config overrides), `test/sarvam.test.js` (new), `test/wispr.test.js` (config body).
2. **Change C (Sarvam TTS):** `server/sarvam.js`, `server/index.js`, `public/app.js`, `public/engine/strings.js`, `README.md`, `test/sarvam.test.js`.
3. **Vercel:** `server/index.js` (export `handleRequest`), `api/config.js`, `api/transcribe.js`, `api/llm.js`, `api/speak.js`, `api/reminder.js`, `vercel.json`, `package.json` (engines), a test that Docker still starts with no keys.
4. **Change A (information path):** `public/engine/dialogue.js`, `public/engine/strings.js`, `public/engine/template.js`, `public/engine/extract.js`, `public/app.js`, `public/index.html`, `server/llm.js`, `server/ics.js`, `server/index.js`, `test/info.test.js` (new). Cut whole if it cannot be finished (D-65).

Live calls after 1 and 2: a scratchpad script run with `node --env-file=.env`; results go to docs/research.md. The key is never printed or committed.

### C. Questions

None blocking. Assumption 2 is a conflict resolved by the later decision and reported back.
