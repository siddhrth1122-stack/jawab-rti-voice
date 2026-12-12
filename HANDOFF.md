# Handoff: Jawab, final round

This file hands the work over from the local Claude Code session on Siddharth's Mac to Claude Code on the web (claude.ai/code). Read it in full before doing anything, then read CLAUDE.md and WORKFLOW.md.

Written 12 Dec 2026, on branch `spec/grievance-help`.

## Where things stand

- **Jawab** helps a person in India write an RTI application by voice or typing, in Hindi or English. It is in the **final round** of the Scaler x Wispr Flow "India Runs on Voice" hackathon. Round 2 was submitted on 30 Nov 2026. **No final-round brief has been given yet.**
- **Live link:** https://jawab-rti-voice.vercel.app. It deploys from `main`.
- **`main` is at 0de8c52** ("README: live link"). That is what the judges see. 160 tests passed there.
- **This branch, `spec/grievance-help`,** is main plus two files: this one and `docs/spec-questions-grievance-help.md`. No code has changed.
- **The current step:** /spec for the final-round work is waiting on Siddharth's answers to 24 gap questions. They are in `docs/spec-questions-grievance-help.md`. Nothing has been built for the final round.

## Rules to follow

These come from CLAUDE.md and from Siddharth. They are not optional.

1. **Workflow:** run **/spec**, then **/build**, then **/deploy**, in that order. Never build without an approved spec.md. Never deploy without a fully passing qa-report.md and an APPROVED review.md.
2. **How to work:** list your assumptions first. Stop and ask when anything is unclear. Do the minimum. Touch only the lines needed. Reproduce a bug before you fix it.
3. **What to ask Siddharth for:** only accounts, logins, payments, API keys and facts about his users. Decide everything else yourself, or put it through the product manager.
4. **Keys:** never ask for, accept or store passwords, tokens or API keys in chat, code or commits. Never commit real keys. Never print `.env` values.
5. **Before every push,** check that no key value is in the tracked files (for example `git grep --cached -qF -e "$KEY"` for each key).
6. **Pushing to `main` redeploys the live link.** Don't do it during judging unless Siddharth asks. Work on branches. Pushing a branch makes a Vercel preview, not a production deploy.
7. **Production:** never deploy to production, run a migration on a production database, or publish to an app store without Siddharth's explicit confirmation.
8. **Usage:** keep it low, because Siddharth is on the Pro plan. Don't start extra subagents unless the workflow needs them.
9. **When given exact edits:** if Siddharth says "Change nothing else", change nothing else.

## Stack in brief

- **Code:** Node 24, no npm dependencies, vanilla JS. The engine in `public/engine` is shared by the browser and the `node:test` tests.
- **Running it:** `npm test` runs the tests. `npm start` or `docker compose up` serves the app on port 3000.
- **Server:** `server/index.js`, with config in `server/config.js`.
- **Hosting:** Vercel, through `api/*.js` and `vercel.json`.
- **External services:**
  - **Claude:** Haiku 5.5, `claude-haiku-5-5`, with a forced tool choice. Sonnet and Opus are not used by the app.
  - **Sarvam:** `saaras:v4` turns speech into text, and `bulbul:v3` reads text aloud.
  - **Wispr Flow:** optional.
- **Fallback:** with no keys, everything still works using built-in rules and the browser's own speech.
- **`.env` is not on GitHub.** A cloud session runs in no-key mode until Siddharth adds keys in the cloud environment's settings himself.
- **Project documents:**
  - `spec.md`
  - `design.md`
  - `architecture.md`
  - `assumptions.md`
  - `qa-report.md`
  - `review.md`
  - `docs/decisions.md`: decisions D-1 to D-73
  - `docs/research.md`
  - `docs/walkthrough-29nov.md`
  - `docs/deck/`: the pitch deck, as HTML and PDF

## The 7 Dec walkthrough: why the direction changed

On 7 Dec, Siddharth said that the app "is still getting stuck at a lot of places" and that the suggested feature (regional office routing) was "not an actual use case". He also asked how Jawab would make money. So the local session ran four real stories through the live link.

**Setup:**
- Answers were typed, not spoken.
- The live app was in AI mode: `/api/config` gave `llm:true, stt:true, tts:true, wispr:false`.
- The browser was the Claude desktop app's built-in browser, which is Chromium.
- Stories A to C used a desktop width. Story D used a 375 px phone width.

**A. PF claim, in English, on the "My application is stuck" path**

Story typed:

> I applied for PF withdrawal in March 2025 from the Pune office, claim for 48000 rupees, my UAN is 100234567890. It has been rejected twice without reason and now shows under process for 5 months.

What went wrong:
- The draft used the UAN as the claim number.
- The draft said "It has not been decided yet", which is wrong: the claim was rejected twice.
- It dropped the Pune office and the ₹48,000 amount.
- It asked no follow-up questions.

Corrections tried:
- "That number is my UAN, not the claim number. Also the claim was rejected twice, it is not undecided." The app replied "Sorry, I didn't understand."
- "remove the claim number": the same reply.
- "change the number to PUPUN00123450000098765": this one worked.

Also:
- There is no way to say the claim was rejected.
- Accepting the draft jumped from step 3 to step 5, skipping step 4.
- Step 6 never becomes active.

**B. City roads, in Hinglish, on the "I want information" path**

Story typed:

> Mere area mein road 2023 mein bani thi aur ab tak toot gayi hai. Main jaanna chahta hoon kitna paisa kharch hua, contractor kaun tha aur quality check report kya thi. Ye Lucknow nagar nigam ka kaam hai.

What went wrong:
- The story already names Lucknow Nagar Nigam, but the app still asked which central government department to send it to.
- After the user typed "Lucknow Nagar Nigam", the app stopped: "This RTI cannot be made yet… state government matter."

**C. Railways, on the information path**

Story typed:

> How many trains on the Delhi to Patna route ran late in 2024 and what compensation was paid to passengers

What happened:
- The suggested office works, and the draft questions were good.
- The office was shown as "Ministry of Railways, Indian Railways (Northern Railway / East Central Railway)". RTI Online needs one public authority chosen from a list, so a combined name doesn't fit.
- Changing the office or the information requires starting again.

**D. Passport, in Hindi, at 375 px (phone width)**

Story typed:

> मैंने जनवरी में पासपोर्ट के लिए अप्लाई किया था, पुलिस वेरिफिकेशन हो गया लेकिन चार महीने से पासपोर्ट नहीं आया।

What happened:
- The app asked for the date, which was fair, and the answer given was "जनवरी 2026".
- The answer to "Do you have a reference number?" was "No".
- The draft went to the Ministry of External Affairs with no file number, so the office can't identify the case.
- "Police verification done" was dropped.
- When read-aloud ends, the Send button moves by about 48 px, which causes mis-taps.
- Step 1 is 2,677 px tall on a phone, and the mic is out of sight.
- The Hindi draft itself was written correctly.

**The six problems this leaves:**
1. **State and city cases dead-end late.** A state or municipal case only hits the dead end after the whole story is told.
2. **The PF draft misreads the story.** The UAN is taken as the claim number, "rejected" becomes "not decided", the office and amount are lost, and there are no follow-up questions.
3. **Everyday corrections fail.** Only "change the number to …" works.
4. **"No" to the number is accepted.** The draft then can't identify the case, and the progress the user mentioned is dropped.
5. **The Send button moves** when read-aloud ends.
6. **Smaller issues:**
   - Step 6 never becomes active.
   - Step 1 is very tall on a phone.
   - The railway office is given as a combined name.
   - Changing the office needs Start again.

## Use cases and money: the thinking behind the direction

- **Nobody wants an RTI for its own sake.** People want their PF money, passport or pension. An RTI is one way to put pressure on the office. Today Jawab stops at the draft, before the hard parts: filing and paying online, the 30-day wait, the appeal, and reading the reply.
- **Who files RTIs today:**
  - people with a stuck claim or application;
  - government employees asking about their own pension or service records (a large share, not verified);
  - people collecting evidence for court or land disputes;
  - activists and journalists.
- **Most everyday problems are state or city matters,** such as roads, police, ration, land, schools and hospitals. Jawab only covers central bodies.
- **Revenue options, strongest first:**
  1. A flat fee to get stuck money released, starting with PF. People already pay PF consultants a share of the claim; their fees are not verified. Jawab would work out why the claim is stuck and file the right grievance (the EPFO grievance portal or CPGRAMS), then an RTI, then the appeal.
  2. Selling to help desks: CSCs, NGOs and legal-aid clinics, priced per case or per month.
  3. A subscription for people who file a lot: journalists, activists and lawyers.
- **Siddharth's choice:** "Grievance help, then fix". That means repositioning Jawab around getting a stuck case resolved, starting with PF, and then fixing the six problems.

## Next steps

1. **Siddharth answers** the 24 questions in `docs/spec-questions-grievance-help.md`, by number. If he answers "not sure" or "you decide", record that item under Open questions in the spec. Don't decide it silently.
2. **Run /spec again:** the product-manager agent in CHECK mode, with the /spec prompt from that file and all the answers. Repeat until it returns NO GAPS. Then run WRITE mode, show Siddharth the Assumptions, Acceptance criteria and Open questions, and wait for his approval.
3. **Run /build.** Reproduce each problem first, using the exact inputs above, as a failing test where possible.
4. **Run /deploy:** a preview first, and production (`main`) only with Siddharth's explicit yes.

## What did not come across from the Mac

- **`.env`, the API keys.** They are only on the Mac. Siddharth adds them himself in the cloud environment's settings if needed.
- **The local session's chat history and memory notes.** This file replaces them.
- **The local project folder is in iCloud Drive's Trash** (`.Trash/RTI`). Siddharth should move it back to the Desktop if he wants to keep the local copy and its `.env`.
