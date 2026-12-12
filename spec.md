# Spec: Jawab, RTI by voice

Hackathon: Scaler x Wispr Flow "India Runs on Voice", Round 2. Theme: Public infrastructure and civic services. Submission deadline: 30 Nov 2026, 11:59 pm IST.
**(12 Dec) Final round: "Grievance help, then fix".** Finale Sun 13 Dec 2026. This round's work must be live by Sun 13 Dec 2026, 5 pm IST. Everything this round changes is in §3.11, AC-146 to AC-175 and Appendix T, and is marked "(12 Dec)" elsewhere. Everything not marked still holds. **Approved by Siddharth on 12 Dec 2026.**
Product decisions referenced as D-n are in /Users/siddharthprakash/Desktop/RTI/docs/decisions.md. Research is in /Users/siddharthprakash/Desktop/RTI/docs/research.md.

## 1. Problem statement

A citizen has an application stuck with a central government body, such as a PF claim, a passport, a tax refund or a pension. An RTI application can ask for its status and for who is responsible for the delay, but it has to be written down. Most people can explain their problem out loud but cannot write it as an RTI. According to people Siddharth has spoken to who have filed RTIs, citizens today do one of three things: go back to the office, pay an agent or cyber cafe to write the RTI, or give up.

Jawab lets the citizen speak his story in Hindi or Hinglish and get a finished RTI to paste into RTI Online (rtionline.gov.in). The app asks by voice only for missing facts and reads the draft back for confirmation. The output also shows where the RTI goes, the fee and how to file it, plus a reminder for the first appeal.

(30 Nov) Siddharth: "RTIs are not just for checking on the lost applications and PFs and everything. They're also to get general information from the government." For example, how much a department spent on a project. Jawab also drafts an RTI asking a central public authority for any information he names (§3.9, Change A).

(12 Dec) On 7 Dec Siddharth said the app "is still getting stuck at a lot of places". Four stories were run through the live link (HANDOFF.md) and six problems were found: state and city cases dead-end late; the PF draft misreads the story; everyday corrections fail; "No" to the number gives a draft the office cannot identify, and progress the user mentioned is dropped; the Send button moves when read-aloud ends; and four smaller issues. Siddharth chose the direction "Grievance help, then fix": Jawab is positioned around getting a stuck case resolved, with RTI as one lever, starting with PF, and the six problems are fixed (§3.11). No user evidence exists for this direction, and no user test has run.

## 2. Target user

- A citizen speaking for himself in Hindi or Hinglish, on a phone or laptop browser, who has a stuck application with a central government body.
- (30 Nov) The same citizen when he wants information held by a central public authority, not about an application of his own (§3.9, Change A).
- Judges evaluating the hackathon entry, who run it with `docker compose up` (no keys) or open the live link.
- Cyber cafe operators are roadmap only and not a target user of this build.
- (12 Dec) The citizen alone is the app's user this round. CSCs, NGOs and legal-aid desks appear only in the deck, as a route to customers. Final-round mentors use the live link themselves, off-script; the jury (top 15) judges the deck and pitch.

## 3. Scope

### 3.1 The flow (all six steps work end to end and appear in the demo)

1. **Speak the story.** He holds a button and speaks his story. Recording stops when he releases the button, or after 120 seconds (D-7m). (Changed 29 Nov: he first chooses a language and answers whether he has a number (D-42, D-44). He then taps to start and taps to stop (D-43), or types (D-46).)
2. **Follow-up questions.** (29 Nov: on-screen "don't have" buttons, D-45, and the "Your case so far" panel, D-47.)
   - The app asks by voice, in Hindi, only for the facts that are missing:
     - which office or department, which means one row of the authority table;
     - the application or claim number;
     - the date he applied.
   - Each round asks for all currently missing facts in one prompt.
   - There are at most three rounds. After three, the draft goes ahead without the missing facts.
   - A fact he says he does not know is not asked again (D-7l).
3. **Read-back.**
   - The app shows the draft and reads back in Hindi the facts it found and the RTI questions.
   - The questions are a fixed set of four with the wording in D-1:
     - (a) current status and date-wise progress;
     - (b) names and designations of the officers who handled it;
     - (c) the time limit under the citizen's charter or rules;
     - (d) the action taken on the delay.
4. **Accept or correct.**
   - He says "theek hai" or another accept phrase (D-2) to accept.
   - Or he corrects by voice: change the number, change the date, change the case, or remove a question (D-2).
5. **Output.** The output screen shows:
   - the finished RTI text in Hindi and in English, each with a copy button (D-14) (29 Nov: English first, for RTI Online; Hindi for post or print only; D-48);
   - the public authority and ministry or department it goes to;
   - the Rs 10 fee and the BPL fee-exemption line (D-7n);
   - the ready-to-file status (D-6) and any "Not given" facts;
   - step-by-step filing instructions for RTI Online (research.md §2).
6. **Reminder.** A downloadable .ics calendar file with a day-30 reminder to file a first appeal if no reply comes (D-3).

### 3.2 Behaviour rules

- Never put a fact in the RTI text that the user did not say. Ask instead.
- State on screen that the app drafts the RTI and does not give legal advice.
- Nothing is stored on any server. Only my details (D-38) and My RTIs (D-39) are stored, and only in that browser (D-40). No audio or transcript is stored anywhere (D-10). (29 Nov: the speaking-language choice is also stored in that browser, D-42.)

### 3.3 Inputs and modes

- **Input:** voice through the browser microphone. (29 Nov: or typed text, plus on-screen buttons; D-45, D-46.)
- **Speech to text:**
  - Uses the Wispr Flow API, from the server, when its key is set.
  - Otherwise uses Chrome's built-in speech recognition with `lang = "hi-IN"`. (Changed 29 Nov: `"hi-IN"` or `"en-IN"`, as chosen by the user, D-42.)
  - (30 Nov, Change B) A server speech-to-text provider, when `STT_PROVIDER` and `STT_API_KEY` are set, comes before both (D-64).
- **Follow-up questions and corrections:**
  - Use the Claude API (D-8) when `ANTHROPIC_API_KEY` is set.
  - With no keys, rule-based and template mode completes the whole flow.
- **Draft text:** built from the D-1 template in both modes.
- **Spoken prompts:** the browser's Hindi text to speech.
- **"key not set":** shown only for a feature that stops working because a key is missing (D-15).
- **Authority table:** the 8 central cases in D-5. (30 Nov: the information path uses no table row. It uses the department the user names, D-63.)

### 3.4 Edge cases

All handled as written in D-7 a–n:
- (a) microphone permission denied
- (b) empty or garbled transcript
- (c) no Hindi voice
- (d) no table match
- (e) state body (12 Dec: also stopped early by body name, §3.11.3)
- (f) English or another language
- (g) two applications
- (h) correction not understood
- (i) no speech recognition and no Wispr key
- (j) LLM failure
- (k) Wispr failure
- (l) "pata nahi"
- (m) long recording
- (n) fee exemption

### 3.5 Packaging and deliverables (all built before the GitHub step)

- **docker-compose.yml** exposing `3000:3000`. The app starts with no .env file and no keys.
- **.env.example** listing every environment variable with placeholder values.
- **README:**
  - what the app does;
  - the one-command run;
  - every environment variable;
  - how no-key mode works;
  - the live link;
  - how Wispr Flow was used to build it;
  - when priority 2 or 3 ships: what is stored in the browser, and how to delete it (D-40).
- (12 Dec: final-round deliverables are in §3.11.9. No new video is made.)
- **YouTube demo**, public or unlisted, 3 minutes or less, showing a live voice run of all six steps. Siddharth records it (D-13).
- **Pitch deck PDF**, at most 30 pages and 10 MB. It covers:
  - problem and solution;
  - users and how many there could be (funnel per D-12);
  - dependencies, cost or failure risk, and the fallback;
  - the launch plan.
- **Live link**, optional bonus: a public HTTPS URL with no login, showing the same prototype as the repo. Hosted per D-9 with Siddharth's Claude key, no spending cap (round-2 answer 1). It uses Wispr Flow only if a key is obtained.
- **Public GitHub repo:** this is the last step. Siddharth logs in to GitHub himself, then the repo is created and pushed.

### 3.6 Success measure (checked after submission, not by QA)

- 5 real people with stuck applications each finish the flow without help, as defined in D-11: ready-to-file output, a copy button pressed and the .ics downloaded, within 10 minutes.
- Success is 5 of 5.
- Run 2–13 Dec 2026, only if shortlisted.
- (12 Dec) This test has not run and is not a pass mark this round. The final-round success measure is §3.11.10.

### 3.7 Change of 28 Nov 2026: clarity, colour, my details, My RTIs (D-34)

Siddharth saw the design and said: "Nothing is understandable in that design. User details, past submitted RTI, any other relevant information should also be there." He also said: "No colours as well, no instructions on how to do it." He chose Option B and answered "Rework first". The core build of §3.1–3.5 is already done. This change is added to it.

- **Priority 1 (must ship): clarity and colour rework.**
  - The D-35 colour palette.
  - A six-step tracker, a heading, an explanation line and a next-step line on each screen (D-36).
  - A "how it works" strip on the main screen (D-36).
  - A summary card on the output screen (D-37).
- **Priority 2: my details.**
  - Name, address and mobile are spoken once and saved only in this browser.
  - They are added at the end of both RTI texts (D-38).
- **Priority 3: My RTIs.**
  - A list of past drafts, with date, authority and the day-30 appeal reminder date. It is saved only in this browser (D-39).
- **Privacy line and README** are updated to say what is stored and where (D-40).
- **Cut rule.** If time runs short, priority 3 is dropped first, then priority 2. A dropped priority's ACs are not checked, and none of its screens, buttons or wording appear. With priority 2 dropped, D-4 and the original AC-24 apply. With both dropped, the D-33 privacy line stays.

### 3.8 Change of 29 Nov 2026: rework after Siddharth's no-key test (D-41)

Siddharth tested http://localhost:3000 in no-key mode (Chrome hi-IN, rule-based) and asked for a rework. Product choices were delegated to the product manager. "P1" (must ship) and "P2" (cut first) are 29 Nov labels, separate from the 28 Nov priorities 1–3. Nothing in this change needs an API key.

- **P1:**
  - a speaking-language choice, हिंदी (hi-IN) or English (en-IN), remembered in this browser (D-42);
  - tap to start and tap to stop (D-43);
  - an up-front "do you have a number?" yes/no (D-44);
  - "don't have" buttons for the number and the date (D-45);
  - a type-instead-of-speak box on every voice step (D-46);
  - the two-part layout with "Your case so far" (D-47);
  - an RTI Online-safe English text with check 6, the Hindi text labelled for post or print only, and revised filing steps (D-48).
- **P2:**
  - case buttons and a read-back accept button (D-45);
  - a "keep ready" line above the filing steps (D-49).
- **Cut rule.** P2 is dropped first. A dropped P2 item's ACs are not checked, and none of its UI or wording appears. P1 is not dropped.

### 3.9 Change of 30 Nov 2026: information RTIs and server speech to text (D-60 to D-65)

Siddharth asked for both changes on 30 Nov. He rejected a spending-only version: "Apart from spending, that was just an example I gave. There are other ways where an RTI comes into the picture." Product details were delegated to the product manager.

- **Change A: information RTIs.**
  - **Path choice (D-60).** On the main screen he picks "My application is stuck" (the default, the flow as before) or "I want information from a government office".
  - **Inputs (D-60).** He gives what information he wants, in his own words (at most 1000 characters), and which central department or office should give it (at most 100 characters), by voice or typing. There are at most three follow-up prompts, and no number or date is asked.
  - **Drafting (D-61, amends D-1 for this path only).**
    - With no LLM key, his words are one question, used verbatim.
    - In LLM mode, the LLM turns his words into 1 to 5 numbered questions in English and Hindi. Output that fails the D-61 checks is replaced by the verbatim question.
    - The rest of the text comes from the D-61 template.
  - **RTI Online text (D-62).** The English text keeps the D-48 rules and the 3000-character cap. A Devanagari department, or a Devanagari information text in verbatim mode, is asked again in English letters. The app never transliterates.
  - **Authority (D-63).** The department is used as he said it, and is labelled as not checked on RTI Online. Filing step 4 tells him to choose the matching ministry. The D-7e state check runs on the department only. (12 Dec: an early check by body name also runs on the information text, §3.11.3. The department can be changed at read-back, §3.11.6.)
  - **Reuse (D-63).** Read-back, accept, "remove a question", my details, ready-to-file, copy buttons, fee, the .ics, My RTIs, the tracker and the case panel are reused.
- **Change B: speech to text on every browser (D-64).**
  - When STT is configured, the browser records audio and the server sends it to the provider. Browser speech recognition is not used.
  - The provider is Sarvam AI (Open question 41, answered 30 Nov).
  - With no STT key, the order is Wispr, then browser speech where it exists, then typing, as before.
- **Cut rule (D-65).**
  - Each change is dropped whole if not through QA and review in time. A dropped change's ACs are not checked, and none of its UI or wording appear.
  - Change A is dropped first.
  - Change C follows the Change B cut rule.
- **Change C: Sarvam text to speech (D-66).** Siddharth: "Use Sarvam for text-to-speech as well." When STT is configured with Sarvam, the spoken prompts and read-back are fetched from a server endpoint (`/api/speak`) that uses the same key, in the chosen language, and the browser plays the audio. With no key, or when the call fails or times out, the app uses the existing `speechSynthesis` path with the D-51 watchdog.

### 3.10 Change of 30 Nov evening: less scrolling (D-70)

Siddharth: "No one wants to scroll this much." "The scrolling on the first page is okay, but scrolling on the second page, when the person is choosing the department, is a lot." "Ask the product manager to go through the screens once, not just the first and the second screen, but all the screens. And figure out where the scrolling is a lot and improve that." Every screen was measured on 30 Nov (docs/screens/README.md). Product details were delegated to the product manager.

- **Layout and display only.** No existing string, dialogue step, engine rule, server route or RTI text changes. The only new text is four bilingual labels for folded sections, given word for word in D-70.
- **Must ship (never dropped):**
  - **A. Department choice.** The case buttons sit in two columns with smaller gaps. On follow-up prompts, the case buttons and the "don't have" buttons come directly after the question, before the transcript card.
  - **B. Mic bar.** The speak button is an 80 px circle with its label beside it, in a bar at most 128 px high (was 239 px, 29% of a phone screen). The space kept free for the bar shrinks with it.
  - **C. Notices.** On the step 2 to 4 screens and the no-draft screens, the legal and privacy lines fold into a closed section. The main screen and the output screen keep them visible, as today.
- **D. Read-back buttons (dropped second).** "Looks right, continue" and "Start again" move up, directly under the read-back sentences and above the RTI text. The RTI text stays visible.
- **E. Output folds (dropped first).** The English text (its copy button stays visible above it), the Hindi text with its copy button, and the keep-ready line with the 8 filing steps each fold into a closed section.
- **Unchanged:** the main screen (apart from the smaller mic), the My details screens (apart from the smaller mic), My RTIs, the My RTIs entry screen, and the transcript card on the details review, which is there on purpose (AC-62).
- **Cut rule.**
  - A, B and C are not dropped.
  - If time runs short, E is dropped first, then D.
  - A dropped item keeps today's layout. Its ACs are not checked, and none of its labels appear.
  - **Missed pixel cap.** If an item is built as D-70 specifies and still misses one of its pixel caps (which are estimates, Assumption 33), QA records the measured value. The main session then rules on it, as in D-69. No extra layout change is made just to reach a number.

### 3.11 Final round, 12 Dec 2026: "Grievance help, then fix"

Sources: the /spec prompt and 24 questions in docs/spec-questions-grievance-help.md, Siddharth's answers and the product manager's decisions (relayed by the main session on 12 Dec), and the 7 Dec walkthrough in HANDOFF.md. Product details not answered by Siddharth were delegated to the product manager; Siddharth may overturn any of them. All new Hindi is the product manager's draft and unreviewed, like D-17.

**Final-round judging (brief).** Mentors' round: build depth 50% (logic, data and fallbacks beyond the APIs), live reliability 20% (mentors use it themselves, off-script), voice-first flow 15%, user fit for voice 15%. Jury round (top 15): problem and market 25%, competitive edge and adoption 25%, technical depth 25%, risks and challenges 25%. Special awards: Best UX, Moonshot, Best use of voice.

**Terms used in this section.**
- **Both modes** means no-key rule mode (no keys, http://localhost:3000) and Claude mode (`llm:true`, on the Vercel preview). In Claude mode, a failed Claude call, or one that takes more than 15 seconds, gives the rule result for that step (D-7j).
- **Stuck path** and **information path** are the two D-60 paths.
- **Given** means the value is in the case state after the story, follow-ups and corrections.
- **Devanagari value** means a free-text value containing a letter in U+0900–U+097F (digits ०–९ excepted).
- **Left out (D-48 rule):** a Devanagari value is kept in the Hindi text and left out of the English text (and the grievance text), and the output shows the D-48 left-out message with the field's label in place of {नाम/पता} / {name/address}. The app never transliterates.

#### 3.11.1 Repositioning

- README and deck position Jawab as "get your stuck case resolved", with RTI as one lever, starting with PF.
- In the app, only the PF output changes for this (§3.11.7). The main screen, the strip and the other seven cases keep their wording (Assumption 35).
- Usage limit: "keep usage low" means Claude Code usage while building. Nothing in the app changes for it.

#### 3.11.2 PF: facts, text and follow-ups (problem 2)

Applies to the stuck path when the case is `pf`.

- **Facts kept from the story and answers:**

| Fact | Taken when | Example |
|---|---|---|
| UAN | 12 digits after "UAN" / "यूएएन" / "यू ए एन" (digit groups split by spaces are joined). Never the claim number. | "my UAN is 100234567890", "UAN 1002 3456 7890" |
| Claim number | as today (D-2 number), but never a value taken as the UAN or amount | "claim ID PUPUN00123450000098765" |
| Status | **rejected** if a reject word is said (reject, rejected, rejection, खारिज, ख़ारिज, रिजेक्ट); otherwise **pending** if a pending word is said and not negated (pending, under process, in process, process mein, atka, atak, stuck, लंबित, पेंडिंग, अटका, अटकी, प्रोसेस में). Rejected wins over pending. | "rejected twice … now under process" = rejected |
| Rejection count | a count in the same sentence as a reject word: once, twice, thrice, {n} times, {n} baar, {n} बार, with n as digits or number words | "do baar reject hua" = 2; "do baar office gaya" sets nothing |
| EPFO office | a place named with office / ऑफिस / दफ़्तर ("Pune office", "office Delhi ka", "Delhi wale office") | "Pune" |
| Amount | a number with Rs / ₹ / rupees / rupaye / रुपये / रुपए, or after amount / राशि / अमाउंट; Indian grouping and number words allowed | "Rs 1,20,000" = 120000; "पचास हज़ार रुपये" = 50000 |
| Form type | only if said: Form 19, Form 10C or Form 31 (also फॉर्म) | "Form 19" |
| Rejection date | only if said, with a reject word ("rejected on …") | |

- **Text (English; replaces the D-1 first paragraph for `pf` only):**
  `I applied for a PF claim{ ({form})}{ on {date}}{ (application/claim number: {claim})}{ for Rs {amount}}{ (EPFO office: {office})}.{ My UAN is {uan}.}{ {status_en}} Please provide the following information:`
  - status_en: rejected: `It was rejected{ once| {n} times}{, most recently on {rejection_date}}.`; pending: `It has not been decided yet.`; not given: left out.
- **Text (Hindi):**
  `मैंने{ {date} को} पीएफ दावे{ ({form})} के लिए आवेदन किया था{ (आवेदन/दावा संख्या: {claim})}{, राशि ₹{amount}}{ (EPFO दफ़्तर: {office})}।{ मेरा UAN {uan} है।}{ {status_hi}} कृपया निम्नलिखित सूचना प्रदान करें:`
  - status_hi: rejected: `यह दावा{ एक बार| {n} बार} खारिज किया गया{, आख़िरी बार {rejection_date} को}।`; pending: `इस पर अब तक निर्णय नहीं हुआ है।`; not given: left out.
  - D-1 fill rules apply ({date} wording, parts with a missing fact left out).
- **Questions when status is rejected (replace the D-1 four for `pf` only; Open question 50):**
  - R1. A copy of each order or note by which my above claim was rejected, and the reasons for each rejection recorded in the file. / मेरे उपरोक्त दावे को खारिज करने वाले प्रत्येक आदेश या नोट की प्रति, तथा फ़ाइल में दर्ज प्रत्येक अस्वीकृति के कारण।
  - R2. The rule, circular or instruction relied on for each rejection, with a copy of the relevant part. / प्रत्येक अस्वीकृति के लिए जिस नियम, परिपत्र या निर्देश का सहारा लिया गया, उसके संबंधित अंश की प्रति सहित।
  - R3. The names and designations of the officers who decided each rejection. / प्रत्येक अस्वीकृति का निर्णय लेने वाले अधिकारियों के नाम और पदनाम।
  - R4. The current status of my above claim, and the date-wise progress made on it from the date of receipt to the date of your reply, including the movement of the file. / मेरे उपरोक्त दावे की वर्तमान स्थिति, तथा दावा प्राप्ति की तारीख से आपके उत्तर की तारीख तक उस पर हुई तारीख-वार प्रगति, फ़ाइल की आवाजाही सहित।
  - Pending or not given: the D-1 four, unchanged. Removing a question works as D-2.
- **Authority (answer 4):** unchanged, the EPFO CPIO row (D-5). The office is named only in the body. No address.
- **Follow-ups:** the claim number, date and status are asked when missing, in the same rounds as today (D-17 rows). When status is missing, the round prompt ends with "और क्या आपका क्लेम खारिज हुआ था या अभी लंबित है? / And was your claim rejected, or is it still pending?" with buttons "खारिज हुआ / Rejected", "अभी लंबित है / Still pending" and "पता नहीं / Don't know" (D-45 style). "Don't know" leaves status not given. UAN, office, amount, form and rejection date are not asked on the "Yes" path.
- **Read-back** also shows and speaks the UAN sentence, the status sentence, "EPFO दफ़्तर: {office} / EPFO office: {office}" and "राशि: ₹{amount} / Amount: Rs {amount}" when given.
- **Devanagari office:** left out (D-48 rule), label "EPFO दफ़्तर / EPFO office".

#### 3.11.3 Early stop for state and city bodies (problem 1; amends D-7e and D-63)

- On **both paths**, right after the story (step 1 input), the app checks it for a body name below. On a match it shows the D-7e screen with the D-58 line at once: no follow-up, department, confirm or English-letters prompt comes first. The check is rule-based in both modes and makes no `/api/llm` call.
- **Body names** (case-insensitive; Latin and Devanagari): nagar nigam, nagar palika, nagar parishad, municipal, municipality, नगर निगम, नगर पालिका; panchayat, पंचायत; police, पुलिस, thana, थाना; ration, राशन; tehsil, तहसील, patwari, पटवारी, khasra, khatauni, land records, zameen, ज़मीन, जमीन; bijli vibhag, bijli board, electricity board, electricity department, बिजली विभाग, बिजली बोर्ड; RTO, आरटीओ, regional transport office; sarkari school, government school, सरकारी स्कूल; sarkari aspatal, government hospital, district hospital, zila aspatal, सरकारी अस्पताल, जिला अस्पताल.
- **Not stopped:** on the stuck path, a story that also matches a D-5 keyword (the central row is used, as D-7e). On the information path, a story that also contains "Ministry of", "Government of India", "central government", "भारत सरकार", "केंद्र सरकार", "Kendriya Vidyalaya", "केंद्रीय विद्यालय", "AIIMS" or "एम्स".
- The existing D-7e check (after no central match) and the D-63 department check stay as they are.

#### 3.11.4 Corrections in everyday words (problem 3; amends D-2)

At read-back on the stuck path, a reply may carry one or more of these operations. Every recognised operation is applied, in the order said, and the updated draft is read back.

| Op | What it does | Applies to |
|---|---|---|
| UAN swap | moves the current claim number to the UAN, if it is exactly 12 digits; otherwise the D-7h message and no change | pf |
| Remove number | removes the claim or application number (listed "Not given" as today on the "Yes" path) | every stuck case |
| Status | sets rejected or pending, with a count if said (§3.11.2 words; negated words ignored) | pf |
| Office | sets the EPFO office. "Office" with a D-5 keyword still changes the case (D-2). | pf |
| Amount | sets the amount | pf |
| Date | sets the date (D-2, now with the forms below) | every stuck case |
| UAN | sets the UAN (12 digits) | pf |
| Number | as D-2 | every stuck case |

- **Languages:** Hindi, Hinglish in Latin and in Devanagari, and English, as typed or as speech-to-text returns them.
- **Number forms:** digits; Devanagari digits; digit groups split by spaces or Indian commas; digit words in sequence (zero–nine, शून्य–नौ, ek–nau); Hindi and Hinglish number words 1–99 with सौ/sau, हज़ार/hazaar, लाख/lakh; years in words ("दो हज़ार पच्चीस" = 2025).
- A reply with no recognised operation gets the D-7h message, unchanged.
- In Claude mode the LLM maps the reply onto these operations only; its values pass §3.11.8.

#### 3.11.5 No reference number, and progress facts (problem 4; amends D-44 and D-53)

- **Identifiers.** When the number is not given by any route ("No" on D-44, the "don't have" button, or a D-7l phrase), the app asks the case's identifiers below, once the case is known and the follow-up rounds are done, before read-back. One identifier per prompt, each asked once, each with the button "मेरे पास यह नहीं है / I don't have this". These prompts do not use up the three rounds. An identifier already given is not asked. The passport file number is asked only after "No" on D-44 (Open question 52). Answers are cleaned as D-60, at most 100 characters (D-62 too-long prompt). A D-7l phrase or the button leaves it not given. A UAN answer without exactly 12 digits is not kept, and the prompt is shown once more.

| Case | Identifier (label hi / en) | Prompt (hi / en) |
|---|---|---|
| pf | UAN | कृपया अपना UAN बताइए। / Please tell me your UAN. |
| pf | EPFO दफ़्तर / EPFO office | आपका PF किस शहर के EPFO दफ़्तर में है? / Which city's EPFO office is your PF with? |
| passport | पासपोर्ट फ़ाइल नंबर / Passport file number | आपकी रसीद पर पासपोर्ट फ़ाइल नंबर होता है। वह बताइए। / Your receipt shows a passport file number. Please tell me it. |
| passport | पासपोर्ट सेवा केंद्र / Passport Seva Kendra | आपने किस पासपोर्ट सेवा केंद्र में आवेदन किया था? / At which Passport Seva Kendra did you apply? |
| itr | असेसमेंट ईयर / Assessment year | रिफंड किस असेसमेंट ईयर का है, जैसे 2025-26? / Which assessment year is the refund for, for example 2025-26? |
| civil_pension | जिस विभाग से रिटायर हुए / Department retired from | आप किस मंत्रालय या विभाग से रिटायर हुए? / Which ministry or department did you retire from? |
| nps | नियोक्ता या नोडल दफ़्तर / Employer or nodal office | आपका NPS किस नियोक्ता या नोडल दफ़्तर से है? / Which employer or nodal office is your NPS with? |
| esi | नियोक्ता / Employer | आपकी कंपनी (नियोक्ता) का नाम क्या है? / What is your employer's name? |
| esi | ESIC शाखा / ESIC branch | आपकी ESIC शाखा किस जगह है? / Where is your ESIC branch? |
| aadhaar | आधार केंद्र / Aadhaar centre | आपने किस जगह के आधार केंद्र पर आवेदन किया था? / At which place's Aadhaar centre did you apply? |
| post | डाकघर / Post office | किस डाकघर से भेजा था या खाता खोला था? / Which post office did you send it from, or open the account at? |

  - The Aadhaar number is never asked.
  - For `pf`, the UAN and office go into the §3.11.2 fields. For the other cases, given identifiers go into one sentence after the "I applied for…" sentence: `Details to identify my application: {label_en}: {value}, {label_en}: {value}.` / `मेरे आवेदन की पहचान के लिए विवरण: {label_hi}: {value}, {label_hi}: {value}।` None given: the sentence is left out.
  - D-53 stands: after "No", the number is shown as "Don't have one", not "Not given".
- **Progress facts (a fixed list; Open question 51).** A fact is kept only when the story or an answer says it; it is never asked. Its fixed sentence goes after the identifiers sentence and before "It has not been decided yet."

| Case | Said (examples) | English | Hindi |
|---|---|---|---|
| passport | police verification done / ho gaya / complete, पुलिस वेरिफिकेशन हो गया | Police verification has been completed. | पुलिस वेरिफिकेशन पूरा हो चुका है। |
| passport | police verification nahi hua / not done / pending, पुलिस वेरिफिकेशन नहीं हुआ | Police verification has not been done yet. | पुलिस वेरिफिकेशन अभी तक नहीं हुआ है। |
| itr | e-verify / e-verified / ई-वेरिफाई (not negated) | I have e-verified the return. | मैंने रिटर्न ई-वेरिफाई कर दिया है। |
| aadhaar | biometric / बायोमेट्रिक (not negated) | My biometrics have been taken. | मेरा बायोमेट्रिक लिया जा चुका है। |
| every case except pf | documents submitted / jama kar diye / दस्तावेज़ जमा / कागज़ जमा (not negated) | I have submitted the documents. | मैंने दस्तावेज़ जमा कर दिए हैं। |

  - For `pf`, status (§3.11.2) is the progress fact.
- **Devanagari identifier values:** left out (D-48 rule), with the identifier's label.

#### 3.11.6 Smaller fixes (problems 5 and 6)

- **Send button (problem 5).** The type-box "भेजें / Send" button does not move when read-aloud ends.
- **Tracker (17b, per D-36).** Step 4 shows from the first speak-button tap, the first character typed in the type box, or a tap on "Looks right, continue", until the reply is handled. On the output screen, segments 1–4 are ticked. After the .ics button is pressed, step 6 shows with all six ticked and the D-36 step-6 next-step line. Both paths.
- **Mic on a phone (18a).** After setup, the speak button is visible without scrolling at 375×667.
- **Railway zone (19a; Claude mode, information path; amends D-71).** The LLM may return `department_options`: 2–4 names, each valid under D-71. A suggestion or option containing "/" is invalid. With 2 or more valid options, the confirm prompt reads "कौन-सा दफ़्तर सही है? / Which office is right?" with one button per option, plus "नहीं, दूसरा बताऊँगा / No, I'll name it". Saying or typing an ordinal (pehla/पहला/first/1 to chautha/चौथा/fourth/4) or an option's name without the word "Railway"/"Railways" (Latin, case-insensitive) chooses it. The department is the chosen option, exactly. No-key mode is unchanged.
- **Change the office without Start again (20; information path read-back; amends D-61).**
  - A button "दफ़्तर बदलें / Change the office" on the read-back shows the D-60 department prompt. A reply with an office word (office, daftar, दफ़्तर, ऑफिस, vibhag, विभाग, department) and a change word (badlo, बदलो, बदलिए, बदलना, change) does the same; if it also names an office after the words, that name is used at once.
  - The new department goes through D-62, D-63 (state check) and §3.11.3 as a department answer. The questions are unchanged, and the draft is read back again. A D-7l phrase or empty answer leaves the department unchanged. These prompts do not use the D-60 budget.
  - The D-61 Start-again message becomes "आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए। / To change the information you asked for, press 'Start again'."

#### 3.11.7 PF grievance help (answers 6b, 7a, 8a, 11)

Only the `pf` case on the stuck path. The other seven cases and the information path get no grievance help.

- **Order block** on the output screen, directly above the summary card:
  - "आपका PF कैसे निकलवाएँ, क्रम से / Getting your PF released, in order"
  - "1. आज: नीचे दी गई शिकायत EPFO के शिकायत पोर्टल पर दर्ज करें। / 1. Today: file the complaint below on the EPFO grievance portal."
  - "2. अगर {N} दिन में हल न हो, तो नीचे दिया RTI, RTI Online पर फ़ाइल करें। / 2. If it is not resolved in {N} days, file the RTI below on RTI Online."
  - **N** is researched during the build from an EPFO or government source and recorded in research.md with the source, marked unverified. With no source, or if this research is cut, line 2 has no "{N} दिन में" / "in {N} days".
  - The D-3 file-today line is not shown for `pf`. The .ics is unchanged (its D-3 text already moves the dates if he files later).
- **Grievance block**, directly below the order block:
  - "EPFO शिकायत पोर्टल के लिए शिकायत (अंग्रेज़ी में) / Complaint for the EPFO grievance portal (in English)"
  - the portal name and URL as recorded in research.md, followed, while research.md marks them unverified, by "Jawab ने यह पोर्टल ख़ुद नहीं जाँचा है। / Jawab has not checked this portal itself."
  - a copy button "शिकायत कॉपी करें / Copy complaint" (D-17 copy messages), visible without a tap;
  - a closed `<details>` "शिकायत का टेक्स्ट देखें / See the complaint text" holding the text.
- **Grievance text (English only):**
  `I applied for a PF claim{ ({form})}{ on {date}}{ (claim ID: {claim})}{ for Rs {amount}}{ (EPFO office: {office})}.{ My UAN is {uan}.}{ {status_en}} Please settle my claim. If it cannot be settled, please tell me in writing the exact reason and what I need to do to correct it.`
  - Same facts and rules as the RTI text, D-48 allowed set only.
  - The grievance portal's field limits are researched and recorded in research.md, marked unverified. If a limit for this field is recorded, the text at the maximum lengths of this spec is within it.
- **If the grievance text is cut:** the grievance block is absent, and order line 1 becomes "1. आज: EPFO के शिकायत पोर्टल पर शिकायत दर्ज करें। / 1. Today: file a complaint on the EPFO grievance portal."

#### 3.11.8 Claude mode

- Fixes 2 to 4 work in both modes.
- In Claude mode the LLM may return the §3.11.2 facts, identifiers and progress-fact ids, and the §3.11.4 operations. The server or app drops a value, and uses the rule result for that field, when:
  - a digit run in it (after number-word and ०–९ conversion) is not in any transcript; or
  - an office or identifier value is not in any transcript (case-insensitive); or
  - a status, form or fact id is not one listed here.
- LLM failure or a time over 15 seconds gives the rule result (D-7j, AC-40), including on the live link.

#### 3.11.9 Deliverables

- **Tests:** `npm test` covers every §3.11 rule. Each problem is first reproduced as a failing test or recorded steps, then fixed and re-run (CLAUDE.md rule 5).
- **Live link:** a Vercel preview first. Production (`main`) only after Siddharth's explicit yes, and before 5 pm IST on Sun 13 Dec.
- **README:** updated (AC-171).
- **Deck** in docs/deck/ (HTML and PDF), with new slides: business model, market size, competition and moat, risks.
  - **Business model** (delegated by Siddharth): RTI drafting free for citizens; a paid flat-fee "PF resolution pack" per case, price marked "Hypothesis"; compared with PF consultants' percentage-of-claim fees, marked "unverified" unless sourced; a B2B per-case or monthly plan for CSCs, NGOs and legal-aid desks as the route to customers; no payments in the app.
  - **Evidence:** researched public data only (for example EPFO claim-rejection or grievance figures), each figure sourced or marked unverified, under the D-12 rules. The deck states plainly that no user test has run.
  - **Risks:** wrong grievance text; EPFO portal changes; UAN privacy; AI errors covered by the rule fallback; central bodies only.
- **No new demo video.**

#### 3.11.10 Success measure

- Re-run the 7 Dec walkthrough (HANDOFF.md, stories A to D, exact inputs; B and C under both Hindi and English chosen), plus the off-script set in Appendix T. **Pass = every item passes in both modes.**
- The D-11 5-person test is not a pass mark.

#### 3.11.11 Cut order

If time runs short, cut in this order (first cut first):
1. Tracker fix (step 6, and step 4 not skipped): AC-160.
2. Change the office without Start again: AC-162, row C8 and the office change in row W-C.
3. Railway zone: AC-161.
4. Research on N: line 2 keeps the order with no number of days (AC-163).
5. Grievance text: falls back to wording only (§3.11.7 last bullet). AC-164 is not checked, and AC-165 is.

Never cut: fixes 1 to 5, both modes, voice corrections, the mic visible on a phone, the deck, the README.
A cut item's ACs are not checked, and none of its UI or wording appears.

## 4. Non-goals

- Automatic filing on RTI Online. The user pastes the text in himself; the portal has no public API.
- Login, user accounts, or storing any user data on a server (Option C, not chosen; D-34).
- Syncing my details or My RTIs across browsers or devices, or exporting or backing them up.
- Editing a saved RTI in My RTIs, or downloading an .ics from My RTIs (D-39).
- Speaking saved details aloud, or sending them to the server or the LLM as text (D-38).
- Payments, including paying the RTI fee in the app.
- State RTI portals and state public authorities.
- First and second appeals, beyond the day-30 reminder.
- Operator (cyber cafe) mode.
- A local LLM inside docker (round-1 answer 2).
- Typed text input or a text editor for the draft (D-7a, D-7h). (Changed 29 Nov: typed answers are now in scope (D-46). A text editor for the draft is still out of scope.)
- Transliterating names or addresses between scripts (D-48).
- English spoken prompts, or an English read-back draft, when English is chosen (D-42).
- Storing audio or transcripts anywhere (D-10). Storing details or drafts anywhere other than that browser's `localStorage` (D-40).
- Questions added by the app or the LLM beyond the fixed four (D-1). (Changed 30 Nov: on the information path only, the LLM words 1 to 5 questions from the user's own words, D-61.) (Changed 12 Dec: a rejected PF claim uses the fixed R1–R4, §3.11.2.)
- More than one stuck application per RTI (D-7g).
- Cases outside the eight table rows (D-7d). (Changed 30 Nov: the information path takes any central department the user names, D-60.)
- (30 Nov, information path) Topic templates; checking the department name on RTI Online; finding the CPIO or the CPIO's address; life-and-liberty 48-hour requests; advice on Section 8 exemptions; more than one department per RTI; correcting the department or the information text other than by Start again. (Changed 12 Dec: the department can be changed at read-back, §3.11.6. The information text still needs Start again.)
- (30 Nov, speech to text) Choosing the provider in the app; speech to text on the device; more than one provider at a time.
- (30 Nov evening, D-70) Changing any wording, the dialogue, the engine, the server or the RTI texts to reduce scrolling; changing the My RTIs entry screen.
- A business model section in the deck, unless Siddharth decides one (Open questions). (Changed 12 Dec: in scope, §3.11.9.)
- (12 Dec) Still out of scope this round: first-appeal drafts; payments in the app; state and municipal public authorities, beyond the early stop; operator mode for CSC, NGO or legal-aid staff.
- (12 Dec) CPGRAMS text; grievance help for any case other than PF or for the information path; a Hindi grievance text; filing the grievance or RTI for the user.
- (12 Dec) Routing the PF RTI to a regional office, or any office address.
- (12 Dec) Progress facts outside the §3.11.5 list, or quoting the user's own words for them; asking for progress facts.
- (12 Dec) Railway zone choice in no-key mode, or working out the zone from a place.
- (12 Dec) A new demo video; a user test; any in-app change for the business model.

## 5. Assumptions

1. Every item the prompt marks "PM decides", and every edge case not on Siddharth's list (round-1 answer 7), is decided by the product manager in docs/decisions.md. Siddharth may overturn any of them.
2. The LLM provider is the Anthropic Claude API, using Siddharth's existing credits (round-1 answer 2). There is no local LLM.
3. With no Wispr Flow key, Chrome speech recognition is used without any "key not set" message (round-2 answer 3). The same applies to rule-based mode when no LLM key is set.
4. The live link may use Chrome speech recognition if no Wispr Flow key arrives. Siddharth accepted this for the demo (round-2 answer 2) but did not answer it separately for the live link.
5. The Wispr Flow path is built to the documented API (research.md §3). Unless Siddharth obtains a key, it is tested only against a stub of that API, not the real service.
6. Siddharth dictates all his prompts, answers and instructions to Claude with Wispr Flow (round-2 answer 4). Claude writes the README and deck, and Siddharth reviews them (round-1 answer 5).
7. The RTI text is produced in both Hindi and English until Siddharth chooses the final language (round-1 answer 1, D-14).
8. The 8 authority rows were verified on RTI Online on 28 Nov 2026 (research.md §2). They are assumed unchanged during evaluation.
9. The RTI Online request-text limit is taken as 3000 characters. This is unverified (D-6). (29 Nov: confirmed by the guidelines page, research.md "RTI Online live check"; D-48.)
10. Claude writes all code in a fresh repo with no Round 1 code. The work is committed locally throughout 28–30 Nov.
11. Accounts are created and signed into by Siddharth himself, and keys are entered by him into .env or the host's settings, never in chat, code or commits. This covers hosting, YouTube, GitHub, hackathon submission, the Anthropic key and Wispr Flow.
12. The user test happens 2–13 Dec 2026, only if shortlisted (round-1 answer 6). No test results appear in the deck.
13. The hackathon's own checks (link checks, 300-line rule, Wispr Flow usage) are as stated in the prompt. They were not independently verified.
14. For the 28 Nov change only, Siddharth's request overrides D-4, D-10/D-33 (nothing stored, and the privacy line), D-16 (minimal style), D-22 (nothing persists after Start again) and the non-goals on stored data. This is from the main session's instructions. The overrides are recorded in D-34.
15. The priority order comes from Siddharth's answer "Rework first". Priority 1 must ship. Priority 3 is dropped first, then priority 2 (D-34).
16. The core build of §3.1–3.5 is complete (39 tests pass, and `docker compose up` works). The change is built on top of it. Its README and privacy line currently say "Jawab saves nothing".
17. `localStorage` keeps data until the user clears the site's data. In a private or incognito window it is lost when the window closes. The deletion text in D-38/D-39 relies on this. It is general browser behaviour and was not checked in research.md.
18. Chrome's `hi-IN` recognition may return a name and address in Devanagari. Those values appear in the same script in the English RTI text (D-38). (Changed 29 Nov: such a value is now left out of the English text, D-48.)
19. Nothing in research.md forbids personal details in the RTI Online request text. RTI Online also collects them in its own form fields (research.md §2), so with priority 2 they appear in both places.
20. (29 Nov) Every detail of the 29 Nov feedback that Siddharth did not specify was delegated to the product manager. His feedback reached the product manager paraphrased by the main session.
21. (29 Nov) The cause of the garbled transcript (recognition fixed to hi-IN while he spoke English or Hinglish) is a hypothesis. It was not reproduced, because that needs a real microphone (Open question 36).
22. (29 Nov) "People don't have one" means they have no application or reference number, not that they have no application. The D-1 "I applied for…" sentence stays (Open question 37).
23. (29 Nov) RTI Online accepts spaces and line breaks in the request text, though the quoted rule does not name them. This is unverified.
24. (29 Nov) Chrome's `en-IN` recognition returns Latin script for English and Hinglish speech. This is general behaviour, not checked in research.md.
25. (29 Nov) The 28 Nov priorities 2 and 3 are in the build (public/app.js has the details and My RTIs code).
26. (30 Nov) "Other ways where an RTI comes into the picture" is read as any information held by a central public authority. Siddharth's words reached the product manager through the main session.
27. (30 Nov) Product details of both changes are delegated to the product manager (Siddharth's standing rule, given through the main session). Accounts, keys and the provider choice stay with Siddharth.
28. (30 Nov) Chrome speech recognition returns no words on Siddharth's laptop, and Google's own demo does the same (his report). The cause was not investigated.
29. (30 Nov) The existing MediaRecorder and `toWav16k` path works in Safari, Firefox and Edge as well as Chrome. This is not verified (Open question 42).
30. (30 Nov) Whichever provider is chosen accepts 16 kHz mono WAV and Hindi and English (hi-IN, en-IN). Its per-request audio limit, pricing and Hindi or Hinglish quality are not in research.md and are unverified.
31. (30 Nov) RTI Online's ministry and public-authority lists let the user find the department he named. This is unverified (Open question 45).
32. (30 Nov) Sarvam's text-to-speech API details, voice names, per-request text length limit and pricing are not in research.md and are unverified (D-66).
33. (30 Nov evening) The heights in docs/screens/README.md are the baseline. The targets in AC-131 to AC-145 are product-manager estimates made from those block heights. They have not been measured on a build. Adding the four D-70 label pairs to the string table `public/engine/strings.js` is allowed, and does not count as an engine change.
34. (12 Dec) CHECK mode returned NO GAPS. Siddharth's answers and the product manager's decisions reached the product manager through the main session. The decisions of this round are written in §3.11, not in docs/decisions.md, because the product manager writes only spec.md.
35. (12 Dec) The repositioning changes in-app wording only on the PF output (§3.11.7). The main-screen heading, the strip and the D-7d/D-7e messages keep their RTI wording, because answer 8(a) keeps the other seven cases unchanged.
36. (12 Dec) The status field, R1–R4 and "never 'not decided yet' for a rejected claim" apply to PF only (answer 8a). The other seven cases keep the D-1 sentence "It has not been decided yet."
37. (12 Dec) "When the user has no reference number" covers every route to a not-given number: "No", the "don't have" button and "pata nahi". The passport file number is asked after "No" because Siddharth listed it, on the reading that the user may not know it is the reference number.
38. (12 Dec) "Atka", "stuck" and "pending" mean the PF claim is pending. This keeps AC-12, AC-86 and AC-87's prompts as they are.
39. (12 Dec) A Devanagari office or identifier value is left out of the English text (D-48 rule) rather than asked again in English letters, to add no prompts.
40. (12 Dec) The early stop is rule-based in both modes. The "police" trigger also stops central police bodies (for example Delhi Police); this is accepted.
41. (12 Dec) Railway options exist only in Claude mode, because no-key mode makes no office suggestion (D-71). The option mechanism is general but is tested on railway zones.
42. (12 Dec) The EPFO grievance portal's name, URL and field limits, and N, are researched during the build and stay unverified until checked. The grievance text is English only.
43. (12 Dec) Claude mode is checked on the Vercel preview with the keys Siddharth sets there himself. A cloud session has no keys (HANDOFF.md).
44. (12 Dec) The "step 6 fix" cut item covers the step 4 fix too, because both are in the tracker.
45. (12 Dec) In Claude mode the story, which may contain the UAN, goes to Anthropic, as all story text already does (D-40). Jawab does not store or log it on a server. My RTIs saves the texts, with any UAN, in that browser only (D-39).
46. (12 Dec) No finale presentation format or time limit was given. The deck keeps the AC-46 limits.
47. (12 Dec) The business model is delegated by Siddharth. The price is a hypothesis. Consultants' fees are not verified (HANDOFF.md).

## 6. Open questions

### Siddharth decides (not decided in this spec)

1. **RTI language:** Hindi, English or both. To be decided once a draft exists. Until then the build outputs both (D-14). (29 Nov: RTI Online accepts only the English text. The Hindi text is for post or print only, D-48.)
2. **Wispr Flow API access.** Will you apply for organisation approval via enterprise@wisprflow.ai? No self-serve sign-up and no developer.wisprflow.com site were found; keys are created at platform.wisprflow.ai after approval (research.md §3). Also unverified:
   - whether Wispr Flow supports Hindi;
   - its pricing and rate limits.
3. **Live link without a Wispr key:** may it use Chrome speech recognition if no key arrives? Assumption 4 says yes.
4. **Business model and who pays.** Not in the deck unless decided. (ANSWERED 12 Dec: delegated by Siddharth; §3.11.9.)
5. **A real RTI in the demo** (asking how many RTIs are filed). You would file it and pay the Rs 10 yourself, and the reply would not arrive before 30 Nov. It is not in the demo unless you decide to include it.
6. **Live link spend protection.** The live link has no spending cap on your Claude credits and no login, so anyone can use it. Do you want a per-visitor usage limit? None is in scope now.
7. **Hindi RTI wording (D-1).** It was drafted by the product manager and has not been reviewed by a native legal-Hindi reader. Do you want to review it, or have someone review it?

### Unverified research (to check before relying on it)

8. RTI Online request-text character limit (D-6). (Resolved 29 Nov: 3000, from the guidelines page; D-48.)
9. Free-tier sleep and payment terms for Koyeb and Render (D-9).
10. Market figures that could not be verified are excluded from the deck unless verified from the primary source (D-12):
    - 1.86 lakh first appeals;
    - EPFO 796/174 lakh;
    - 57% Indian-language preference.

### Decided by the product manager ("PM decides"), recorded in docs/decisions.md

11. Final RTI question wording, and fixed or adapted: D-1
12. Confirmation phrases and correction flow: D-2
13. What day 30 counts from: D-3
14. Name and address in the RTI text: D-4
15. Authority table fields and cases: D-5
16. Ready-to-file check: D-6
17. All edge-case behaviour, listed and unlisted: D-7
18. LLM provider: D-8
19. Live link hosting: D-9
20. Storing recordings and transcripts: D-10
21. Where "finish" ends, and the time limit: D-11
22. Market funnel: D-12
23. Who records the demo video: D-13
24. "Key not set" display: D-15

### Added by the 28 Nov change

Siddharth decides:

25. **Real or made-up details in the public demo.** With priority 2, the YouTube video and any screenshots show a name, address and mobile number in the RTI text. Will you use your real details or made-up ones? This is not decided in the spec and changes no AC.

Decided by the product manager (delegated; Siddharth may overturn any of them):

26. Change scope, what it overrides, priority and cut rule: D-34
27. Colour palette and allowed decoration: D-35. This includes the hue choice: saffron, navy and green on warm off-white.
28. Step tracker mapping, headings, explanation and next-step lines, "how it works" strip: D-36
29. Output summary card: D-37
30. My details: entry points, capture, cleaning, applicant block, never spoken or sent as text, no transliteration: D-38
31. My RTIs: what is saved, list fields, day-30 date from the created date, delete: D-39
32. Privacy line variants, Start again, README: D-40
33. **Shared phones.** Saved details and past RTIs stay on the device for anyone who uses it next. The only protection is the delete buttons (D-38, D-39). No auto-expiry is in scope.

Still unverified:

34. The Hindi wording added in D-36 to D-40 has the same unreviewed status as D-17 (Open question 7).
35. **Non-Latin characters in the RTI Online request box.** research.md does not record whether the request text box accepts Devanagari. If it accepts only Latin letters, digits and a few symbols:
    - the Hindi RTI text (already in the core build) cannot be pasted as it is;
    - with priority 2, the English text also contains a Devanagari name or address (D-38).

    Check this on the live form, together with the 3000-character limit (item 8).

    (Resolved 29 Nov: RTI Online accepts only A–Z, a–z, 0–9 and `, . - _ ( ) / @ : & ? \ %`. This is handled by D-48.)

### Added by the 29 Nov change

Siddharth decides or checks:

36. **Microphone check of the language fix.** This can only be done with a real microphone.
    - In Chrome at http://localhost:3000, choose "English", tap, say "My PF claim is stuck since March", then tap again. The expected transcript is these words in Latin letters.
    - Then choose "हिंदी", and say "मेरा पीएफ का पैसा मार्च से अटका है". The expected transcript is that sentence in Devanagari.
    - Report what each one shows. If English is still garbled, D-42 is not the fix.
37. **ANSWERED 29 Nov by Siddharth: no number only (Assumption 22 holds).** **No number, or no application?** The spec assumes "people don't have one" means no number (Assumption 22). If you meant people who never applied for anything, the D-1 template ("I applied for…") does not fit them, and a new template would be needed. That is not in scope now.
38. **ANSWERED 29 Nov by Siddharth: yes, English prompts (D-50, AC-96).** **English prompts.** When English is chosen, the prompts are still spoken in Hindi and read-back still shows the Hindi draft (D-42). Do you want English voice prompts? They are not in scope now.

Still unverified:

39. Whether RTI Online accepts spaces and line breaks (Assumption 23). Also, the form fields after the OTP (authority, name, address, PIN, citizenship, BPL) come from a third-party source and were not seen live (research.md). Both affect D-48 and D-49.

Decided by the product manager (delegated; Siddharth may overturn any of them):

40. Rework scope, P1/P2 and cut rule: D-41. Language choice: D-42. Tap to talk and the reissued lines: D-43. Up-front number question: D-44. Don't-have, case and accept buttons: D-45. Typing: D-46. Layout: D-47. RTI Online-safe text and filing steps: D-48. Keep-ready line: D-49.

### Added by the 30 Nov change

Siddharth decides or checks:

41. **ANSWERED 30 Nov by Siddharth: Sarvam AI (`STT_PROVIDER=sarvam`, key set by him in .env). He also said: "Use Sarvam for text-to-speech as well." (Change C, D-66.)** **Speech-to-text provider: Sarvam AI (recommended for Hindi and Hinglish) or Groq Whisper.** Change B's provider code cannot be built until you answer (D-65). You then create the account and put the key in .env and on the host yourself (Assumption 11).
42. **Real-device voice check.** Once the key is set, on the live link or localhost, record one Hindi and one English sentence in each of these browsers and report what each shows:
    - Chrome on your laptop;
    - Safari on a Mac;
    - Safari on an iPhone;
    - Firefox;
    - Edge.

    The ACs use a stub provider only (Assumptions 28 and 29).
43. The new Hindi strings in D-60 to D-64 are unreviewed, like Open question 7.

Still unverified:

44. **LLM-worded questions.** In LLM mode, the app automatically rejects only an added number (D-61). An added name, place or other word is caught only if the user notices it at read-back.
45. Whether RTI Online lists every central department a user may name, and whether step 4 of D-63 is enough for him to find it (Assumption 31).
46. The chosen provider's per-request audio limit, pricing and Hindi quality (Assumption 30). If the limit is under 120 seconds, the recording limit on the STT path is lowered to it (D-64).

Decided by the product manager (delegated; Siddharth may overturn any of them):

47. Information path choice and flow: D-60. Drafting and the D-1 amendment: D-61. Characters, English letters and lengths: D-62. Authority, state check, output and reuse: D-63. Speech to text: D-64. Cut rule: D-65.

### Added by the 30 Nov evening change

Still unverified:

48. The four new D-70 Hindi labels are unreviewed, like item 43.

Decided by the product manager (delegated; Siddharth may overturn any of them):

49. Scroll change scope, the layout of each screen, the labels and the cut rule: D-70.
    - The read-back keeps the full RTI text visible, so that screen stays about 4 phone screens tall. Only its buttons move up.
    - Folding the RTI text there would mean changing AC-18, AC-33 and D-28.

### Added by the 12 Dec final-round change

Siddharth decides, reviews or does:

50. **Wording review.** R1–R4, the PF text and the grievance text (§3.11.2, §3.11.7) are the product manager's drafts. Review them, or have someone review them. Until then they ship as drafted.
51. **List review.** The identifier lists and the progress-fact list (§3.11.5) are the product manager's drafts. Review or add to them.
52. **ANSWERED 12 Dec by Siddharth: keep asking it.** **Passport file number after "No".** It is asked because your answer listed it (Assumption 37). Confirm, or say to drop it.
53. **ANSWERED 12 Dec by Siddharth: Claude mode is tested on the Vercel preview.** **Keys on the Vercel preview.** Claude-mode checks need `ANTHROPIC_API_KEY` (and the Sarvam key) set by you for the preview. Without them, Claude mode cannot be checked before production.
54. **Production yes.** Production is deployed only after your explicit yes, before 5 pm IST on Sun 13 Dec.
55. **ANSWERED 12 Dec by Siddharth: keep the main screen as is (Assumption 35 holds).** **In-app wording.** The main screen still says "Make an RTI for your stuck application" (Assumption 35). Say if you want it changed.

Still unverified:

56. The EPFO grievance portal's name, URL, form fields and text limits; N (days to wait before the RTI). Researched during the build and marked unverified (Assumption 42).
57. PF consultants' fees, and the "PF resolution pack" price (a hypothesis).
58. No user evidence exists for the direction, and no user test has run. The deck says so.

Decided by the product manager (delegated; Siddharth may overturn any of them):

59. Everything in §3.11 not answered by Siddharth: the PF fact rules and text, R1–R4, the status prompt, the body-name list and exceptions, the correction operations and number forms, the identifier and progress-fact lists, the grievance and order blocks, the railway options, the office-change wording, the Claude-mode checks and the off-script set (Appendix T).

## 7. Acceptance criteria

"No-key mode" means no .env file and no keys set. "LLM mode" means `ANTHROPIC_API_KEY` is set. Unless stated otherwise, each flow criterion must pass in no-key mode in desktop Chrome on http://localhost:3000.

**Reading AC-1 to AC-81 after 29 Nov (D-41).**
- "Hold button" and "hold-to-speak button" mean the D-43 tap-to-speak button. "Press and hold" means the first tap, and "release" means the second tap.
- "Transcript" includes text typed in the D-46 box.
- A criterion that involves the application number is checked with "हाँ, है / Yes" chosen on the D-44 question.
- Every D-17 label and every D-36 or D-38 line reissued in D-43 or D-48 is checked against the reissued wording.

### Startup and packaging

- **AC-1:** On a fresh clone with no .env file, `docker compose up` starts without error, and http://localhost:3000 returns HTTP 200. That page is the Jawab main screen showing the hold-to-speak button, not a default server page.
- **AC-2:** docker-compose.yml maps port `3000:3000`, and the compose setup does not fail when .env is absent.
- **AC-3:** .env.example exists and lists every environment variable the code reads, each with a placeholder value and no real key. At minimum it lists `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` and the Wispr Flow key variable.
- **AC-4:** .gitignore excludes `.env`. No file in the git history contains a real key, as checked by searching the history for `sk-ant-` and for the value of any key used during testing.
- **AC-5:** The repo has at least 300 non-blank, non-comment lines of source code written for this project. Generated files, lock files and vendored libraries are excluded from the count.

### Main screen and notices

- **AC-6:** The main screen and the output screen both show, as text, that Jawab drafts the RTI and does not give legal advice, in Hindi and English.
- **AC-7 (changed 28 Nov):** The main screen shows the privacy line that names where voice and text are sent. It is the D-33 line if neither priority 2 nor priority 3 ships. Otherwise it is the D-40 line (AC-79).
- **AC-8:** With no keys, the main screen opens and the full flow completes (AC-10 to AC-30). The text "key not set" does not appear anywhere in Chrome.
- **AC-9 (changed 29 Nov):** In a browser with no `SpeechRecognition`/`webkitSpeechRecognition` and no Wispr Flow key, the hold button is disabled and the screen shows "Speech to text: key not set" and the "open it in Chrome" message from D-7i. Once the D-44 question is answered, the D-46 type box is enabled, and the flow completes by typing.

### Step 1: speak

- **AC-10 (changed 29 Nov, D-43):** One tap starts recording, and a second tap stops it. The transcript of what was said is shown on screen.
- **AC-11 (changed 29 Nov):** A recording not stopped by a second tap stops on its own at 120 seconds.

### Step 2: follow-up questions

- **AC-12:** For the spoken story "Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi", the app matches the `pf` row. Its first follow-up prompt asks for the claim number and the application date, and does not ask for the office or department. (29 Nov: checked with "Yes" on D-44; for "No", see AC-86.)
- **AC-13:** Every follow-up prompt is shown on screen in Devanagari Hindi, and is spoken with a voice whose language tag starts with `hi` when one is available.
- **AC-14:** A follow-up prompt asks only for facts that are still missing. A fact supplied in an earlier answer is not asked again.
- **AC-15:** After three follow-up rounds with facts still missing, the app goes to read-back without a fourth question. The output lists the missing facts under "Not given".
- **AC-16:** An answer of "pata nahi" or "yaad nahi" to a fact marks it "Not given", and the fact is not asked again. (29 Nov: so does the D-45 button, AC-87.)
- **AC-17:** For a story that says only "pension" with no other table keyword, the app asks which pension it is, naming the PF/EPS, central government and NPS options. This counts as one round.

### Steps 3 and 4: read-back, accept, correct

- **AC-18:** Read-back shows the draft and speaks in Hindi the matched authority, any number and date given, and each remaining RTI question.
- **AC-19:** Saying any accept phrase from D-2, including "theek hai", moves to the output screen.
- **AC-20:** Saying "number badlo, number hai 12345" (or an equivalent with the "number" keyword) replaces the number in both texts with 12345, and the updated draft is read back.
- **AC-21:** Saying "sawal do hatao" removes question 2 from both texts and renumbers the rest. When one question is left, a request to remove it is refused with a spoken message.
- **AC-22:** A reply that is neither an accept phrase nor a recognised correction leaves the draft unchanged and plays the D-7h message. After two such replies in a row, the screen also shows the note about editing in the RTI Online text box.

### Step 5: output

- **AC-23:** The output screen shows the RTI text in Hindi and in English, each built from the D-1 template. Each text has its own copy button, which puts exactly that text on the clipboard. (29 Nov: the order and labels are set by AC-90, and English question 3 by D-48.)
- **AC-24 (changed 28 Nov):** When no details are saved, or priority 2 is not shipped, neither text contains the applicant's name, address, phone number or a signature block (D-4). When details are saved, AC-66 applies instead.
- **AC-25:** Every application number and every date part (day, month, year) in the output text appears in one of the user's transcripts. When a fact was not given, its whole template part is left out and no placeholder or `{`/`}` appears.
- **AC-26:** The output shows the selected row's `public_authority` and `ministry_department`, exactly as in the D-5 table.
- **AC-27:** The output shows the fee as Rs 10 and the BPL exemption line from D-7n.
- **AC-28 (changed 29 Nov):** The output shows the eight D-48 filing steps, word for word and in order:
  1. open rtionline.gov.in and choose Submit Request;
  2. accept the guidelines;
  3. enter the email ID, mobile and security code, then the email OTP;
  4. choose the ministry or department, then the public authority shown;
  5. enter name, address, PIN code, citizenship and BPL;
  6. paste the copied English text, not the Hindi;
  7. pay Rs 10, or tick BPL and upload proof;
  8. submit and note the registration number.
- **AC-29 (changed 29 Nov):** The output shows "Ready to file: Yes" only when all six D-6 checks pass, including D-48 check 6. Otherwise it shows "Ready to file: No" and names each failed check.

### Step 6: reminder

- **AC-30:** The .ics download is a valid iCalendar file with one VEVENT. That event:
  - is all-day, dated the download date (Asia/Kolkata) plus 30 days;
  - has a VALARM at 09:00 that day;
  - has a SUMMARY that mentions the first appeal;
  - has a DESCRIPTION that names the public authority and contains the D-3 text.

  It imports without error into Google Calendar or Apple Calendar.

### Edge cases

- **AC-31 (changed 29 Nov):** When microphone permission is denied, the D-7a message, a "Try again" button and the D-43 next-step override are shown, and the flow does not move on by voice. Typing in the D-46 box completes the flow.
- **AC-32:** An empty transcript, or one under 2 words, plays the D-7b message and does not use up a follow-up round.
- **AC-33:** When no `hi` voice is available, the D-7c message is shown. Every prompt still appears as text, and no prompt is spoken with a non-Hindi voice.
- **AC-34:** A story that matches no table row and no state keyword, still unmatched after three rounds, produces no draft. The app shows and speaks the D-7d message listing all eight cases, and shows "Start again".
- **AC-35:** A story containing a D-7e state keyword (for example "ration card") and no central keyword produces no draft. The app shows and speaks the D-7e message. (29 Nov: plus the D-58 line, AC-104.)
- **AC-36:** A story in English (for example "My passport application has been stuck since March") matches the `passport` row, and the follow-up prompts are in Hindi.
- **AC-37:** A transcript with letters outside Devanagari and Latin plays the D-7f message and does not use up a round.
- **AC-38:** A story that matches two table rows (for example PF and passport) gets the D-7g prompt naming both. The draft covers only the chosen one.

### LLM mode and Wispr Flow

- **AC-39:** In LLM mode, AC-12, AC-14, AC-15, AC-19, AC-20, AC-23 to AC-26 and AC-38 pass. The RTI questions in the output are exactly the D-1 questions, minus any the user removed.
- **AC-40:** In LLM mode, if the Claude API is unreachable or takes more than 15 seconds, the step finishes in rule-based mode and the flow completes.
- **AC-41:** No API key or Wispr Flow organisation key appears in any file sent to the browser or in any network response to the browser.
- **AC-42:** With the Wispr Flow key variable set and the Wispr Flow URL pointed at a test stub, the server sends that stub a request matching research.md §3. The request has the bearer header, base64 16 kHz mono 16-bit WAV audio and `language` `["hi","en"]`, and the stub's `text` is shown as the transcript.
- **AC-43:** In the AC-42 setup, if the stub returns an error, the app asks the user to speak again and uses Chrome speech recognition for that attempt.
- **AC-44:** Server logs from a full run contain no transcript or draft text.

### Deliverables

- **AC-45:** README.md contains:
  - what the app does;
  - the single command `docker compose up`;
  - every variable in .env.example with its purpose;
  - how no-key mode works;
  - the live link (or "not deployed");
  - a statement that Siddharth dictated all his prompts, answers and instructions to Claude with Wispr Flow, and that Claude wrote the README and deck.
- **AC-46:** The pitch deck is a PDF of at most 30 pages and at most 10 MB, and text extraction (for example `pdftotext`) returns its text. That text covers:
  - the problem and solution;
  - who the users are and how many there could be;
  - dependencies (Wispr Flow, Chrome speech recognition, browser speech synthesis, Claude API, RTI Online), what happens if each becomes expensive or stops working, and the fallback;
  - the launch plan.
- **AC-47:** In the deck, the market funnel follows the D-12 stages. Every figure has a source citation next to it, and every non-data step starts with "Assumption:". These figures are absent, or labelled "unverified":
  - 1.86 lakh first appeals;
  - EPFO 796/174 lakh;
  - 57% Indian-language preference.

  Any EPFO rate shown states its definition.
- **AC-48:** The demo is a YouTube link (public or unlisted), 3:00 or shorter, and shows a live voice run through all six steps.
- **AC-49 (if a live link is submitted):** The live link is HTTPS, needs no login, shows the AC-1 main screen and completes AC-10 to AC-30 in Chrome.
- **AC-50:** The GitHub repo is public. It contains the README, docker-compose.yml, .env.example and the source, and no .env file. It is created and pushed only after Siddharth has logged in to GitHub himself.

### Change of 28 Nov: priority 1, clarity and colour (must ship)

- **AC-51:** Each of these screens shows the D-36 step tracker: the main screen, follow-up, read-back, output, the D-7a message and the no-draft screens (D-7d, D-7e).
  - The tracker has six numbered segments and the text "चरण {n} / 6: {name_hi}", with "Step {n} of 6: {name_en}" below it, using the D-36 names.
  - Done, current and upcoming segments are marked with a tick, a filled number and an outlined number. Colour is not the only difference.
- **AC-52:** The tracker shows:
  - step 1 on the main screen and while the story is recorded or processed;
  - step 2 on every follow-up prompt, including the pension and two-case prompts, and on the D-7d and D-7e screens;
  - step 3 on the read-back screen until the hold button is pressed;
  - step 4 from that press until the reply is handled, and step 3 again after a correction is read back;
  - step 5 on the output screen;
  - step 6, with all six segments marked done, after the .ics button is pressed.
- **AC-53:** Each screen in the D-36 table shows its heading, explanation line and next-step line word for word, with Hindi above English. None of these lines is spoken. With D-7a or D-7i, the next-step line is the D-36 override. (29 Nov: the next-step lines and overrides as reissued in D-43, AC-84. With English chosen, English is above Hindi, AC-100.)
- **AC-54:** The main screen shows the "how it works" strip below the D-27 line (amended 28 Nov, design.md N-1). It has three numbered items with the D-36 wording, each with an inline SVG icon. The strip is not spoken, and it does not appear on any other screen. (29 Nov: item 1 as reissued in D-43.)
- **AC-55:** The output screen shows the D-37 "सारांश / Summary" card above the RTI texts.
  - The card has five labelled rows: case, goes to, number, date applied, fee.
  - The case, authority, ministry, number and date values are identical to those in the RTI texts and in AC-26.
  - A missing number or date shows "नहीं बताया गया / Not given". (29 Nov: after "No" to the number question, the number row shows "नहीं है / Don't have one", AC-99.)
  - The fee row shows "₹10 / Rs 10".
- **AC-56:** The stylesheet defines every D-35 custom property. Each has its D-35 value, or the darker replacement recorded in design.md under the D-35 contrast rule. Each role is used as D-35 states:
  - the hold button background is `--primary` when ready, `--info` when listening, `--thinking` when working, `--speaking` when speaking and `--disabled` when disabled, and each state still shows its D-17 label;
  - "Ready to file: Yes" uses `--success`;
  - "Ready to file: No" and "Not given" use `--warning` (29 Nov: not for the number after "No", AC-99);
  - D-7 error messages use `--error`.
- **AC-57:** Every text and background pair on every screen, including the hold-button label in each state, has a contrast ratio of at least 4.5:1, measured with a WCAG contrast checker.
- **AC-58:** At 360 px viewport width, no screen (including the priority 2 and 3 screens if shipped) scrolls sideways.
- **AC-59:** Loading and using the app makes no request to any origin other than the app's own origin for styles, fonts, icons or scripts.
- **AC-60:** After the priority 1 rework, AC-1 to AC-50 still pass, with AC-7 and AC-24 as changed. (Superseded 29 Nov by AC-94.)

### Change of 28 Nov: priority 2, my details

- **AC-61:** The main screen shows a "मेरी जानकारी / My details" button. When no details are saved, the output screen shows an "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" button. Both open the D-38 details screen, which has no step tracker.
- **AC-62:** The details screen asks for name, then address, then mobile.
  - Each prompt is shown with its D-38 wording and spoken in Hindi, and each answer uses the hold button (29 Nov: or the D-46 type box).
  - Each transcript is shown.
  - "छोड़ें / Skip", or a D-7l phrase, skips the field.
  - The review lists the three fields with their values, or "नहीं दिया / Skipped", each with "फिर से बोलें / Speak again", plus "सेव करें / Save".
  - Save is refused when all three fields are skipped.
- **AC-63:** Mobile cleaning per D-38:
  - "98765 43210", "+91 98765 43210", "098765 43210" and "९८७६५ ४३२१०" are each saved as `9876543210`;
  - "98765" plays the D-38 mobile message and asks again.
- **AC-64:** Name and address cleaning per D-38:
  - "मेरा नाम रमेश कुमार है" is saved as "रमेश कुमार";
  - "my name is Ramesh Kumar" is saved as "Ramesh Kumar";
  - a one-word address plays the D-7b message and asks again.
- **AC-65:** After Save and a page reload, the details screen shows the saved values. A new run to the output screen does not ask for details again, and both texts contain them.
- **AC-66:** With details saved, both texts end with the D-38 block after a blank line following the Section 6(3) line.
  - The block is "भवदीय," / "Yours faithfully," followed by the applicant lines.
  - The values are exactly as saved, with no transliteration.
  - A skipped field's line is absent.
  - D-6 check 4 counts the block's characters.
  - (Changed 29 Nov) In the English text, a name or address line that RTI Online cannot accept is left out (AC-89).
- **AC-67:** From the output screen, "Add my details", Save, and the return to the output screen leave both texts containing the block. The ready-to-file result is recomputed, and both copy buttons copy the updated texts.
- **AC-68:** With `speechSynthesis.speak` wrapped to record its text, a full run with saved details (including read-back) never passes the saved name, address or mobile number to it.
- **AC-69:** In a full run with saved details, in both no-key and LLM mode:
  - no request body from the browser contains the D-38 applicant block, or any answer transcript (29 Nov: or typed answer) from the details screen;
  - server logs contain neither of these.

  Audio sent for speech-to-text, and the user's own story and follow-up transcripts, are excluded from this check.
- **AC-70:** "मेरी जानकारी मिटाएँ / Delete my details" first changes to "पक्का मिटाएँ? / Confirm delete". Pressing it again removes the details from `localStorage`. After a reload, no details are shown and the next output has no block. (Checked only if priority 3 ships:) the D-38 past-RTIs note is shown on the details screen.
- **AC-71:** With `localStorage` made to throw, Save shows the D-38 storage-failure message. The details are still used in the texts until the page is reloaded, and the flow completes.

### Change of 28 Nov: priority 3, My RTIs (dropped first)

- **AC-72:** The first time the output screen is shown for an accepted draft, one entry is added to `localStorage` with the D-39 fields. Its texts equal the texts shown. It holds no transcript. (Checked only if priority 2 also ships:) if details are then added (AC-67), that same entry's texts are updated and no second entry is added.
- **AC-73:** The main screen shows "मेरे RTI ({n}) / My RTIs ({n})", with n equal to the number of saved entries.
  - The list shows entries newest first. Each row shows the created date (DD-MM-YYYY), `label_hi` / `label_en`, `public_authority`, and "अपील रिमाइंडर / Appeal reminder:" with the created date + 30 days in Asia/Kolkata (DD-MM-YYYY).
  - With no entries, the list shows the D-39 empty message.
  - The list shows the D-39 browser-only line.
- **AC-74:** Tapping a row shows its saved Hindi and English texts. Each copy button puts exactly that saved text on the clipboard, and "वापस / Back" returns to the list.
- **AC-75:** "यह RTI मिटाएँ / Delete this RTI" and "सब मिटाएँ / Delete all" each need a second press on "पक्का मिटाएँ? / Confirm delete". After a reload, the deleted entries are gone.
- **AC-76:** Entries survive a page reload. "Start again" deletes neither entries nor saved details (D-40).
- **AC-77:** With `localStorage` made to throw, the output screen shows the D-39 save-failure message, and the flow (copy, .ics) completes.
- **AC-78:** No request from the browser contains a saved entry's text, except the current draft in requests the original flow already makes.

### Change of 28 Nov: privacy line and README (checked when priority 2 or 3 ships)

- **AC-79:** The main screen shows the D-40 privacy line word for word, with {X} filled for exactly the priorities that shipped. Neither "saves nothing" nor "कुछ भी सेव नहीं करता" appears in any file served to the browser.
- **AC-80:** README.md:
  - states which of priority 2 and 3 are in the build;
  - states what is stored, that it is stored only in the browser's `localStorage` and never on a server;
  - explains how to delete it (the delete buttons, or clearing the browser's site data);
  - states that spoken details still go through speech-to-text;
  - (added 29 Nov) states that the speaking-language choice (D-42) is also stored in `localStorage`.

  README.md does not contain "saves nothing", and neither does the pitch deck's extracted text.
- **AC-81:** Each shipped screen shows its D-38 or D-39 line, which says that the data is saved only in this browser and that clearing browser data deletes it:
  - (a) priority 2: the details screen shows the D-38 explanation line;
  - (b) priority 3: the My RTIs list shows the D-39 line.

### Change of 29 Nov: rework after the no-key test (D-41)

Each criterion is labelled P1 (must ship) or P2 (cut first), and is checked in no-key mode.

- **AC-82 (P1, D-42):** Speaking language.
  - The main screen shows "बोलने की भाषा / Speaking language" with the buttons "हिंदी / Hindi" and "English / English or Hinglish".
  - With empty `localStorage`, neither button is selected and the speak button is disabled.
  - Choosing हिंदी makes the next recognition start with `lang` `"hi-IN"`, and choosing English makes it start with `"en-IN"`. This is checked by inspecting the recognition object when it starts.
  - The selected button shows a tick and `aria-pressed="true"`.
  - After a reload, the last choice is still selected.
  - With `localStorage` made to throw, the choice works for the visit and the flow completes.
- **AC-83 (P1, D-43):** Tap to talk.
  - The first tap starts recording and shows "बोलिए… रोकने के लिए फिर दबाइए / Listening… tap again to stop". The second tap stops it.
  - With the recognition object stubbed, results delivered before and after a 5-second gap with no tap both appear in the transcript. If the recogniser ends on its own before the second tap, recording resumes and keeps the earlier text. Recording stops only on the second tap or at 120 s.
  - The ready and speaking labels match D-43 word for word.
- **AC-84 (P1, D-43):** Reissued lines and removed hold wording.
  - The main (both variants), follow-up and read-back next-step lines, the D-7a and D-7i overrides, strip item 1 and the details next-step line each show their D-43 wording word for word. (29 Nov: the read-back line in English mode, and its example after "No", as D-54, AC-100.)
  - No file served to the browser contains "Hold and speak", "release to stop", "hold to reply", "press and hold" or "दबाकर रखें".
- **AC-85 (P1, D-44):** The number question.
  - The main screen shows "क्या आपके पास आवेदन या रेफ़रेंस नंबर है? / Do you have an application or reference number?" with "हाँ, है / Yes" and "नहीं है / No".
  - The speak button and the type box stay disabled until one is chosen.
  - Neither is selected after "Start again" or after a reload.
- **AC-86 (P1, D-44):** The "No" path. With "No" chosen, the story "Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi" gives these results.
  - The first follow-up asks only for the date (the D-17 "date" row). No round asks for the number.
  - An answer "12 March 2026 ko aavedan kiya tha, number 55555" sets the date and does not set 55555 as the number.
  - Neither output text contains an application or claim number part, and the summary card shows the number as "नहीं बताया गया / Not given". (Replaced 29 Nov by AC-99: the summary card shows "नहीं है / Don't have one".)
  - At read-back, "number badlo, number hai 12345" still sets the number to 12345 in both texts.
- **AC-87 (P1, D-45):** "Don't have" buttons. With "Yes" chosen, the PF story above gives these results.
  - The first prompt shows "मेरे पास क्लेम आईडी नहीं है / I don't have the claim ID" and "मुझे तारीख़ याद नहीं / I don't remember the date".
  - Tapping both, with nothing spoken or typed, goes to read-back. The output lists both facts under "Not given" and shows "Ready to file: Yes".
  - Neither fact is asked again.
  - After a typed Tamil answer to that prompt, the D-7f message is shown and both buttons are still shown.
  - The buttons also appear on an AC-17 pension round that asks for the number or the date.
- **AC-88 (P1, D-46):** Typing.
  - The main, follow-up, read-back and details-capture screens each show "या यहाँ लिखिए / Or type here" with "भेजें / Send".
  - With microphone permission denied and "Yes" chosen on D-44, a run completes with typing only, and the typed text is shown as each transcript. The run types "My passport application has been stuck since March", then "pata nahi" to the follow-up, then "theek hai".
  - A typed one-word story gets the D-7b message.
  - A typed Tamil sentence gets the D-7f message.
  - Typed details answers are covered by AC-69.
- **AC-89 (P1, D-48):** RTI Online-safe English. The run uses saved details with the name "रमेश कुमार", a Devanagari address, mobile 9876543210, and the number given as "१२३४५".
  - Every character of the English text matches `[A-Za-z0-9,.\-_()/@:&?\\% \n]`.
  - Question 3 reads "Citizens Charter".
  - The English text contains "12345".
  - The English block has no name or address line, but the Hindi block has both.
  - The D-48 left-out message is shown for the name and for the address.
  - The details screen shows the D-48 English-letters line.
  - For AC-25, a digit converted under D-48 counts as appearing in the transcript.
- **AC-90 (P1, D-48):** Output order. The English text and its copy button come before the Hindi text, and each text has its D-48 line above it word for word. The My RTIs entry screen shows the same two lines.
- **AC-91 (P1, D-48):** Check 6. Given an English text containing "#", either in a unit test of the ready-to-file check or in a run where the number keeps "#", the output shows:
  - "Ready to file: No";
  - the check name "RTI Online के अक्षर / RTI Online characters", with "#" listed;
  - the D-48 "change these characters there" line.

  Nothing in the Hindi text affects check 6.
- **AC-92 (P1, D-47):** Layout, checked on the follow-up and read-back screens.
  - At 1280 px viewport width, the "आपका मामला अब तक / Your case so far" panel sits to the right of the current-question part, and the two do not overlap.
  - At 360 px, the panel is below the current-question part, collapsed when the screen first opens, and opens and closes when its heading is tapped. AC-58 still passes.
  - The panel shows the six D-47 rows. After each answer is handled, the case, number and date rows and the answers list show the new values.
  - The output screen has no panel.
  - "Start again" empties it, and no `localStorage` key holds its contents.
- **AC-93 (P2, D-45):** Case and accept buttons.
  - A "which department" prompt shows eight case buttons. The AC-17 pension prompt shows three. The D-7g prompt shows the two named cases.
  - Tapping "पीएफ / ईपीएस पेंशन / PF / EPS pension" (29 Nov: now "पीएफ / पेंशन (EPFO) / PF or pension (EPFO)", AC-103) gives the same next prompt as saying "PF".
  - On read-back, "ठीक है, आगे बढ़ें / Looks right, continue" goes to the output screen, and D-6 check 2 passes.
- **AC-94 (P1):** After the 29 Nov rework, AC-1 to AC-81 still pass, read as set out at the start of §7 and with the ACs changed on 29 Nov. This replaces AC-60. The LLM-mode criteria (AC-39, AC-40 and the LLM part of AC-69) are checked only when a key is set.
- **AC-95 (P2, D-49):** The D-49 "keep ready" line is shown word for word, directly above the filing steps.

### AC added 29 Nov after Siddharth's answer to Open question 38

- **AC-96 (P1):** When English is chosen (D-42), every prompt, follow-up question and message is spoken (next-step lines stay shown, not spoken, as AC-53) with an English (en-IN, else any en) voice using the existing English half of each D-17/D-36 pair, and the English line is shown first and larger. The read-back speaks the English draft. With Hindi chosen, behaviour is as before. No new wording is invented: the English halves already exist. (D-50) (29 Nov walkthrough: except the D-54 read-back lines, AC-100.)



### ACs added 29 Nov from the user walkthrough (all P1; D-51 to D-59)

- **AC-97 (D-51):** With `speechSynthesis` stubbed so that `onend` never fires, the speak button leaves the "Speaking" label and shows the D-43 ready label within (that utterance's characters × 90 ms + 3 s, max 25 s) of the utterance starting. A text of two or more sentences (split at । . ? !) is passed to `speechSynthesis.speak` as one utterance per sentence.
- **AC-98 (D-52):** The read-back screen shows "फिर से शुरू करें / Start again". Tapping it shows the main screen with the D-44 question unanswered and the "Your case so far" panel empty. After "Yes" or "No" is chosen, a typed story is handled as a new story and does not get the D-7h message.
- **AC-99 (D-53):** After "No" to the number question, with no number added at read-back, no element on the read-back, output (including the summary card and the "Not given" list) or "Your case so far" panel shows the number as "Not given" or uses `--warning` for it. The summary card and panel number rows show "नहीं है / Don't have one". "Ready to file" is "Yes" when the number is the only missing fact.
- **AC-100 (D-54):** With English chosen, on the main, follow-up, read-back, no-draft, output, details and My RTIs screens, every visible Hindi/English pair shows the English line before the Hindi line in DOM order, with a larger computed font size. The English-mode read-back lines match D-54 word for word. With Hindi chosen and "No" to the number question, the read-back next-step example is 'तारीख़ बदलो' / 'tareekh badlo'. With Hindi chosen, the order is unchanged.
- **AC-101 (D-55):** On the main, follow-up, read-back and details-capture screens, the prompt comes before the type box in DOM order. At 360×740, after focusing the type box, the prompt's top edge is inside the viewport and above the bottom bar's top edge.
- **AC-102 (D-56):** A story or answer with a month and no year (e.g. "applied in March") leads to the D-56 year question before the read-back; no year appears in the read-back or texts until the user gives one. Answering "2025" gives "March 2025" in both texts. Tapping "I don't remember the year" proceeds with the month only, lists the year under "Not given", and "Ready to file" stays as it would be otherwise. A year after the current year or before 2000 is asked again. Unit-tested.
- **AC-103 (D-57):** In a new run, the EPFO case label is "पीएफ / पेंशन (EPFO) / PF or pension (EPFO)" wherever it is shown, and the template text is unchanged. My RTIs entries saved before the change keep their saved label.
- **AC-104 (D-58):** The state-matter (D-7e) screen shows the D-58 line word for word below the D-7e message, and the line is not passed to `speechSynthesis.speak`.
- **AC-105 (D-59):** The details capture screen shows the हिंदी / English buttons. Tapping one there sets `aria-pressed="true"` on it, saves it to `jawab.lang`, makes the next recognition start with that `lang`, and the main screen then shows the same choice selected.

### ACs added 30 Nov (D-60 to D-65)

Change A is AC-106 to AC-117, and Change B is AC-118 to AC-123. AC-124 applies whatever is dropped (D-65). "Information path" means "I want information from a government office" is chosen. Strings are checked word for word against D-60 to D-64.

**Change A: information RTIs**

- **AC-106 (D-60):** Path choice.
  - The main screen shows the two D-60 path buttons between the language choice and the D-44 question.
  - "My application is stuck" has `aria-pressed="true"` when the main screen opens: on first load, after a reload, and after Start again. No `localStorage` key holds the path choice.
  - Tapping "I want information" sets `aria-pressed="true"` on it and hides the D-44 question.
- **AC-107 (D-60, D-61):** No-key run, with English chosen and no saved details.
  1. Type "How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024".
  2. The D-60 department prompt is shown. Type "Ministry of Jal Shakti".
  3. Read-back shows. Accept.

  Expected result:
  - The English text equals the D-61 English template with `{department}` = "Ministry of Jal Shakti" and one question, "1. How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024".
  - The Hindi text equals the D-61 Hindi template with the same two values.
  - "Ready to file: Yes".
  - No request is made to `/api/llm`.
  - No number or date is asked at any point.
- **AC-108 (D-63):** On the AC-107 output screen:
  - the D-63 department line, with "Ministry of Jal Shakti", and the central-only line are shown above the texts;
  - filing step 4 is the D-63 wording with "Ministry of Jal Shakti", and steps 1–3 and 5–8 match D-48;
  - the fee and BPL lines are shown.
- **AC-109 (D-62):** English letters.
  - No-key, Hindi chosen, information typed as "वाराणसी में नमामि गंगे पर कितना खर्च हुआ", department "Ministry of Jal Shakti": the D-62 English-letters prompt is shown for "आपको चाहिए जानकारी / Information you want". Typing "How much was spent on Namami Gange in Varanasi" puts that text in the English text. The Hindi text keeps the Devanagari text.
  - In both modes, a department typed as "जल शक्ति मंत्रालय" gets the D-62 prompt for "विभाग / Department".
  - If Devanagari values are given to all three prompts, the draft is still made. "Ready to file: No" names check 6 and lists the Devanagari characters. No value is transliterated.
- **AC-110 (D-62):** Lengths.
  - An information text of 1001 characters gets the D-62 too-long prompt with 1000, and is not kept. One of exactly 1000 characters is accepted.
  - A department of 101 characters gets the prompt with 100. One of exactly 100 characters is accepted.
  - Neither too-long prompt uses up one of the three prompts.
  - With a 1000-character information text, a 100-character department and no saved details, the English text is at most 3000 characters (unit test).
- **AC-111 (D-60):** No department. If the department prompt is answered "pata nahi" three times, the D-60 no-draft message and Start again are shown, and there is no output screen.
- **AC-112 (D-63):** State check.
  - A department "nagar nigam Lucknow" shows the D-7e screen with the D-58 line, and no draft is made.
  - An information text containing "electricity" with the department "Ministry of Power" is not blocked.
- **AC-113 (D-61):** Corrections on the read-back.
  - In verbatim mode, the D-2 remove-question phrase for question 1 leaves the draft unchanged, because at least one question must remain (D-1).
  - "Change the date" or "number badlo" gets the D-61 Start-again message, spoken and shown, and the draft is unchanged.
  - In LLM mode with three questions, removing question 2 leaves two questions, numbered 1 and 2, in both texts.
- **AC-114 (D-61):** LLM mode, with `/api/llm` stubbed.
  - A valid reply with three English and three Hindi items gives both texts with exactly those items, numbered 1–3. The rest of each text is identical to the verbatim-mode text built from the same inputs.
  - Each of these replies gives the verbatim question, with no error message (unit test per case):
    - JSON that does not parse;
    - lists of different lengths;
    - 0 items;
    - 6 items;
    - an English item of 301 characters;
    - an English item containing "'";
    - a Hindi item containing "{";
    - an item containing "2019" when the information text has no "2019";
    - an error or timeout.
  - The request body sent to `/api/llm` contains the information text and does not contain the department or any saved detail.
- **AC-115 (D-61, D-62):** In LLM mode, a Devanagari information text with a valid stub reply gets no English-letters prompt for the information text. If the stub reply is rejected, the prompt is shown.
- **AC-116 (D-60, D-63):** Reuse, checked on the AC-107 run.
  - **Main screen:** the D-60 heading and step-1 prompt replace the stuck-path heading and the D-27 opening line.
  - **Read-back:** it shows and speaks the D-63 read-back script word for word.
  - **Tracker:** the step tracker shows steps 1 to 6 in order.
  - **"Your case so far" panel:** it shows "सूचना हेतु आवेदन / Information request", the department and the information text, with no number or date row.
  - **Summary card:** it shows the case label and the department, with no number or date row.
  - **.ics:** it downloads with the day-30 reminder.
  - **My RTIs:** a new entry has the label "सूचना हेतु आवेदन / Information request", the department as its authority, and the day-30 date.
  - **My details:** with saved details, the D-38 applicant block follows the closing line in both texts.
- **AC-117 (D-60):** The information path asks no more than three follow-up prompts in total, counting D-62 English-letters prompts and excluding D-7b, D-7f, D-7k and too-long prompts. It shows no "don't have" button.

**Change B: server speech to text**

- **AC-118 (D-64):** Settings.
  - `/api/config` returns `stt: true` only when `STT_PROVIDER` is the supported value and `STT_API_KEY` is not empty. Otherwise it returns `stt: false`.
  - With no .env, AC-1 passes and `stt` is false.
  - .env.example lists both variables with placeholder values.
  - The README lists both and the D-64 order.
- **AC-119 (D-64):** Recording path, with STT configured against a stub provider, in desktop Chrome. Other browsers are Open question 42.
  - Tap start, then stop. This posts a 16 kHz mono 16-bit WAV and the chosen `lang` (hi-IN, then en-IN) to `/api/transcribe`.
  - The stub's text is handled as the transcript.
  - `SpeechRecognition` and `webkitSpeechRecognition` are never started.
  - With the Wispr key also set, the STT stub gets the request and the Wispr stub does not.
- **AC-120 (D-64):** Server.
  - The stub receives the audio, the lang and the key.
  - The key does not appear in any response body or served file.
  - The transcribe path writes no file and logs no audio or transcript (unit test).
  - If the stub errors, returns empty text, or does not answer within 30 seconds, `/api/transcribe` returns an error status. The app then shows the D-7k speak-again message with the type box, and the next recording goes to the stub again.
- **AC-121 (D-64):** Length. With STT configured, recording stops at 120 seconds (D-7m), or at the provider's per-request limit if that is set lower (D-64).
- **AC-122 (D-64):** No STT key.
  - Speech input behaves as before AC-118: Wispr if its key is set, else browser speech where it exists.
  - In a browser without speech recognition, the D-7i message with the D-46 type box is shown.
  - No "key not set" text appears for the STT key.
- **AC-123 (D-64):** Privacy line.
  - With STT configured, both halves of the D-40 privacy line read as D-64 with the provider's name.
  - With `stt: false`, the line is unchanged.
  - The README says audio goes to the provider when its key is set and is not stored.

**Both**

- **AC-124 (D-65):** After the 30 Nov changes, AC-1 to AC-105 still pass with "My application is stuck" selected, read as set out at the start of §7. The LLM-mode criteria are checked only when a key is set.

**Change C: Sarvam text to speech (D-66)**

These are checked against a stub of the provider's TTS API, in desktop Chrome.

- **AC-125 (D-66):** Settings.
  - `/api/config` returns `tts: true` only when `STT_PROVIDER=sarvam` and `STT_API_KEY` is not empty. Otherwise it returns `tts: false`.
  - With no .env, AC-1 passes and `tts` is false.
- **AC-126 (D-66):** Spoken lines.
  - With `tts: true`, a two-sentence prompt makes two `POST /api/speak` calls in order, each with that sentence and the chosen `lang` (hi-IN, then en-IN in a second run).
  - The returned audio is played by an `Audio` element.
  - `speechSynthesis.speak` is not called.
  - No next-step line is sent.
- **AC-127 (D-66):** Fallback. Each of these makes that sentence and the rest of the utterance go to `speechSynthesis.speak`, with the D-51 watchdog in place:
  - `tts: false`;
  - the stub returns an error;
  - the stub returns empty audio;
  - the stub does not answer within 10 seconds.
- **AC-128 (D-66):** Speak button. While stub audio plays, the button shows "Speaking". Tapping it stops the audio and starts listening. If audio playback never ends, the button shows the D-43 ready label within the D-51 watchdog time.
- **AC-129 (D-66):** Server.
  - The stub receives the text, the lang and the key.
  - The key does not appear in any response body or served file.
  - The speak path writes no file and logs no text or audio (unit test).
  - With the stub's text limit set below a sentence's length, the server sends parts within the limit, split at spaces, and returns their audio in order (unit test).
- **AC-130 (D-66):** Privacy line.
  - With `tts: true`, both halves of the D-40 privacy line read as D-66, with the provider's name.
  - With `tts: false`, that part is unchanged.
  - The README says spoken text goes to the provider when its key is set and is not stored.

### ACs added 30 Nov evening: less scrolling (D-70)

A, B and C are must-ship. D is AC-137, and E is AC-138 to AC-141. A dropped item's ACs are not checked (§3.10 cut rule).

**Test conditions**
- **Setup.** No-key mode, in desktop Chrome device emulation at 375×812 (as in docs/screens/README.md). No saved details and no My RTIs entries, unless stated otherwise.
- **Scroll height.** This is `document.documentElement.scrollHeight`, measured with every D-70 fold closed.
- **Bar top.** This is the top edge (`getBoundingClientRect().top`) of the fixed speak bar.
- **As the screen appears.** This means after the app's own scroll to the prompt, with no scroll by the tester.
- **Labels.** Labels are checked word for word against D-70.
- **Run P1 (stuck path).**
  1. Choose English, and "No" to the number question.
  2. Type the story "My application is stuck and nobody replies". Any typed story that gets the which-department prompt with eight case buttons and the date button will do.
  3. Tap "PF or pension (EPFO)".
  4. Type "5 January 2025".
  5. Accept.
- **Run P2 (information path).** The AC-107 run.

**A. Department choice (must ship)**

- **AC-131 (D-70 A):** Case buttons.
  - On the Run P1 which-department prompt, the eight case buttons are in two columns:
    - buttons 1 and 2 have the same top edge;
    - button 3's top edge is below button 1's bottom edge.
  - The order and labels are unchanged (AC-93, AC-103).
  - Each case button is at least 48 px high. The group is at most 600 px high (was 707 px).
  - On every follow-up prompt, the case buttons and the "don't have" buttons come before the transcript card in DOM order, directly after the prompt area.
  - The AC-17 pension prompt (three buttons) and the D-7g prompt (two buttons) use the same two-column layout.
  - "I don't remember the date" stays below the group, full width.
  - At 360 px wide, AC-58 passes, and no case button's label overflows it: for each button, `scrollWidth` ≤ `clientWidth`.
- **AC-132 (D-70 A):** Department screen: first view and height.
  - As the Run P1 which-department prompt appears:
    - the prompt's top edge is at y ≥ 0 and above the bar top;
    - case buttons 1 and 2 are entirely above the bar top;
    - the top edges of case buttons 3 and 4 are above the bar top.
  - The scroll height of this screen is at most 2450 px (was 3003).

**B. Mic bar (must ship)**

- **AC-133 (D-70 B):** Size.
  - This applies on every screen with the fixed speak bar: the main screen after setup, follow-up, read-back and details capture.
  - At 375×812 the bar lies fully inside the viewport. In the ready, listening, working and speaking states it is at most 128 px high (was 239).
  - At every width, the speak button is 80 px wide and 80 px high. This includes the main screen's setup state, where the button sits in the page (design A-3).
  - The label is beside the button: its left edge is to the right of the button's right edge. Its words are unchanged in every state.
  - AC-56, AC-57, AC-83, AC-97 and AC-128 still pass.
- **AC-134 (D-70 B):** Space kept for the bar.
  - On the AC-133 screens, scrolled to the bottom, the last content element's bottom edge is above the bar top by 0 to 64 px. So nothing is hidden behind the bar, and no tall empty space is left.
  - At 360×740, AC-101 still passes.

**C. Notices (must ship)**

- **AC-135 (D-70 C):** Fold on the step and no-draft screens.
  - This applies on the follow-up screens (step 2), the read-back screens (steps 3 and 4), and the no-draft screens (D-7d, D-7e and the D-60 no-department message).
  - On these screens, the legal line and the privacy line are inside a `<details>` element. It has no `open` attribute the first time it appears after a page load or after Start again.
  - Its `<summary>` shows "कानूनी सूचना और निजता / Legal notice and privacy".
  - Tapping the summary shows both lines word for word, in the privacy variant in force (D-40, D-64, D-66). Tapping again hides them.
  - Nothing in the block is spoken.
- **AC-136 (D-70 C):** Main and output screens unchanged.
  - On the main screen, in every step 1 state, the legal and privacy lines are visible without any tap, and no summary is shown with them. AC-6, AC-7, AC-79, AC-123 and AC-130 still pass.
  - The output screen's legal line is visible without any tap.

**D. Read-back buttons (dropped second)**

- **AC-137 (D-70 D):** Read-back order and first view.
  - This applies on the read-back screen, on both paths, including after a correction is read back.
  - These elements are in this relative DOM order (other elements, such as the message card, may sit between them):
    1. the read-back sentences (prompt area);
    2. "ठीक है, आगे बढ़ें / Looks right, continue";
    3. "फिर से शुरू करें / Start again";
    4. the transcript;
    5. the next-step line;
    6. the type box;
    7. the "RTI में ये सवाल होंगे। / The RTI will ask these questions." line;
    8. the draft.
  - As the read-back appears in Run P1 and in Run P2, both buttons are entirely above the bar top.
  - The draft is still shown without any tap (AC-18, AC-33, D-28). AC-93 and AC-98 still pass.

**E. Output folds (dropped first)**

- **AC-138 (D-70 E):** English text.
  - The English group is, in this order:
    1. the D-48 English line;
    2. the English copy button and its copy message;
    3. a `<details>` element whose summary shows "अंग्रेज़ी टेक्स्ट देखें / See the English text", and which holds the English text card.
  - With the fold closed, the copy button puts exactly the English text on the clipboard (AC-23). Opening the fold shows that text.
- **AC-139 (D-70 E):** Hindi text.
  - After the English group come:
    1. the D-48 Hindi line, visible without any tap;
    2. a `<details>` element whose summary shows "हिंदी टेक्स्ट देखें / See the Hindi text", and which holds the Hindi text card and its copy button.
  - When the fold is opened, the copy button puts exactly the Hindi text on the clipboard.
  - AC-90 still passes.
- **AC-140 (D-70 E):** Filing steps.
  - These stay visible without any tap, as today: the status, the summary card, "Add my details", the left-out and information notes, the "where it goes" block, and the fee and BPL lines (AC-26, AC-27, AC-55, AC-108).
  - After the fee and BPL lines comes a `<details>` element whose summary shows "RTI Online पर फ़ाइल करने के 8 कदम / 8 steps to file on RTI Online". It holds the D-49 keep-ready line directly above the eight filing steps, all word for word (AC-28, AC-95, and step 4 for AC-108).
  - After it come the reminder line and the .ics button, then the legal line, then Start again. All are visible without any tap.
- **AC-141 (D-70 E):** Output: closed folds and heights.
  - All three output folds have no `open` attribute each time the output screen is shown. This includes the return after "Add my details" and Save (AC-67).
  - Scroll height of the output screen:
    - Run P1: at most 3400 px (was 6496);
    - Run P2: at most 3300 px (the README path-2 output was 5638).

**All items**

- **AC-142 (D-70 C, E):** Fold controls.
  - Each D-70 fold is a native `<details>` with a `<summary>`.
  - Each summary:
    - opens and closes by tap and by keyboard (Enter or Space);
    - is at least 48 px high;
    - shows an open or closed marker.
  - Its label pair follows AC-100: with English chosen, English comes first and is larger; otherwise Hindi comes first.
  - AC-57 passes for every summary.
  - At 360 px, AC-58 passes with every fold open.
- **AC-143 (D-70 A, B, C):** Scroll heights at 375×812.

  | Screen (README number and conditions) | Today | At most |
  |---|---|---|
  | 01 Main, before setup | 2945 | 2945 |
  | 02 Main, English and "No" chosen | 2806 | 2806 |
  | 04 Run P1 read-back | 3655 | 3250 |
  | 06 My details, name prompt | 1680 | 1650 |
  | 07 My details, review (three fields) | 1455 | 1455 |
  | 09 My RTIs, one entry | 812 | 812 |
  | 10 Path 2 main (details saved, one RTI) | 2461 | 2461 |
  | 11 Run P2 department prompt | 1943 | 1550 |
  | 12 Run P2 read-back | 3201 | 2750 |
  | 14 State matter (story "Mera ration card nahi bana, tehsil mein atka hai") | 1472 | 1200 |

  - At 1280×800, each screen in the README table is no taller than on commit ded5d33 with the same inputs.
- **AC-144 (D-70):** Wording and logic unchanged.
  - Compared with commit ded5d33, the only code changes outside `public/index.html`, `public/styles.css` and `public/app.js` are the four D-70 label pairs added to `public/engine/strings.js`. Tests and docs are excepted.
  - No existing string value changes.
  - For Run P1 and Run P2, the English and Hindi texts, every spoken line and the .ics file are identical to those of commit ded5d33 with the same inputs.
- **AC-145 (D-70):** After D-70, AC-1 to AC-130 still pass, read as set out at the start of §7. These amendments apply:
  - **AC-23, with E shipped.** The English text, and the Hindi text with its copy button, are shown when their folds are opened. The English copy button is visible without any tap.
  - **AC-28 and AC-95, with E shipped.** The filing steps and the keep-ready line are shown when the steps fold is opened, with keep-ready directly above the steps.
  - **AC-67, with E shipped.** The Hindi copy button is used with the Hindi fold open.
  - **AC-108, with E shipped.** Filing step 4 is checked with the steps fold open.
  - **design.md.** The rules listed as amended in D-70.

  The LLM-mode and STT criteria are checked only when a key is set.

### ACs added 12 Dec: final round (§3.11)

**Test conditions.** "Both modes" is as defined in §3.11. Inputs are typed; a typed input stands for speech-to-text output, and the number-word and split-digit forms in Appendix T are the speech-to-text forms. Unless stated otherwise: desktop Chrome, no saved details, no My RTIs entries. Rows named W-, S-, P-, N- and C- are in Appendix T. A criterion marked [cut n] is not checked if item n of §3.11.11 is cut.

**Problem 1: early stop**

- **AC-146:** In both modes, for rows W-B (Hindi and English chosen), P1-1, P1-2 and P1-3, the next screen after the story is sent is the D-7e screen with the D-58 line. No other prompt appears before it, no draft is made, and no request goes to `/api/llm` after the story is sent.
- **AC-147:** In both modes, rows P1-N, W-D and P4-2 are not stopped, and AC-112 passes. A unit test shows that each §3.11.3 body name alone stops a story on both paths, and that each information-path exception phrase prevents the stop.

**Problem 2: PF**

- **AC-148:** In both modes, row W-A gives its expected result.
- **AC-149:** In both modes, rows P2-1, P2-2 and P2-3 give their expected results.
- **AC-150:** Unit tests of the `pf` texts:
  - status rejected with count 1, with count 2, with no count, and with a rejection date each give the exact §3.11.2 status sentences in both texts;
  - status rejected: neither text contains "It has not been decided yet" or "इस पर अब तक निर्णय नहीं हुआ है", and the questions are R1–R4 word for word;
  - status pending: the D-1 sentence and the D-1 four questions; status not given: neither status sentence, and the D-1 four;
  - "do baar office gaya" sets no rejection and no count;
  - a labelled 12-digit UAN is never the claim number, and an amount is never the claim number;
  - "sawal do hatao" on R1–R4 leaves three questions, renumbered.
- **AC-151:** In both modes, PF follow-ups:
  - the AC-12 story with "Yes" gets a first prompt that asks for the claim number and the date, and not the status;
  - the story "I applied for my PF claim in March 2025, claim number 12345" with "Yes" gets a prompt with the §3.11.2 status line and its three buttons;
  - tapping "Rejected" gives "It was rejected." and R1–R4; in a second run, tapping "Don't know" gives no status sentence.

**Problem 3: corrections**

- **AC-152:** In both modes, every C1–C8 row, in all four language forms, gives its expected result from its base state. No D-7h message is shown, and the updated draft is read back.
- **AC-153:** In both modes, row W-A-corr gives its expected result. From S1 with the claim number set to "PUPUN00123450000098765", "That number is my UAN, not the claim number" gives the D-7h message and leaves the draft unchanged.

**Problem 4: no number, and progress facts**

- **AC-154:** In both modes, rows W-D, P4-1, P4-2 and P4-3 give their expected results. Also:
  - with "Yes" and a number given, no identifier prompt is shown;
  - on the passport case with "Yes" and "pata nahi" for the number, the Passport Seva Kendra prompt is shown and the file-number prompt is not;
  - each identifier prompt shows its button; a tap leaves that identifier not given, and the prompt is not shown again;
  - after three follow-up rounds are used, the identifier prompts are still shown;
  - no prompt asks for the Aadhaar number.
- **AC-155:** Unit tests: each §3.11.5 progress-fact example gives its sentence in both texts; a negated form gives none (the passport "not done" row excepted); the order is the identifiers sentence, then the facts, then "It has not been decided yet."
- **AC-156:** In both modes, in row P2-3 and the C4 HD and HI rows, the Hindi text contains the Devanagari office, and the English and grievance texts contain no Devanagari letter. The D-48 left-out message names "EPFO दफ़्तर / EPFO office", and D-6 check 6 passes.

**Claude mode**

- **AC-157:** With `/api/llm` stubbed, each of these makes that field equal to the no-key result for the same input: a UAN, amount, count or claim number with digits not in any transcript; an office or identifier not in any transcript; a status, form or progress-fact id not listed in §3.11. A stub error, or no answer within 15 seconds, gives the no-key result for the whole step, and the flow completes.

**Problem 5: Send button**

- **AC-158:** At 375×667 in Chrome device emulation, on the main screen after setup, a follow-up screen and the read-back screen, with speech output stubbed: the "भेजें / Send" button's `getBoundingClientRect()` top and left, read while the app is speaking and again 1 second after speaking ends, differ by at most 1 px, with no scroll by the tester. Checked for speaking ended by `onend`, by the D-51 watchdog, and (with `tts:true` and a stub) by the end of the audio.

**Problem 6: smaller fixes**

- **AC-159:** At 375×667, on both paths, with Hindi and with English chosen, and both with no saved data and with saved details and one My RTIs entry: after the last setup tap (language, path, and on the stuck path the D-44 answer), with no scroll by the tester, the speak button lies fully inside the viewport, and `document.elementFromPoint` at its centre is the button or inside it.
- **AC-160 [cut 1]:** On both paths:
  - on the read-back, after the first character is typed in the type box, and after a speak-button tap, the tracker shows "Step 4 of 6";
  - after accepting by "Looks right, continue", by typed "yes" and by typed "theek hai" (one run each), the output screen shows segments 1–4 ticked and step 5 current;
  - after the .ics button is pressed, the tracker shows "चरण 6 / 6: रिमाइंडर" / "Step 6 of 6: Reminder", all six segments ticked, and the D-36 step-6 next-step line.
- **AC-161 [cut 3]:** Claude mode, information path, story W-C.
  - With `/api/llm` stubbed to return `department_options` ["Northern Railway", "East Central Railway"]: the prompt is "कौन-सा दफ़्तर सही है? / Which office is right?" with one button per option and "नहीं, दूसरा बताऊँगा / No, I'll name it", and no element shows a name containing "/".
  - Tapping "East Central Railway", or typing "east central", "second", "doosra" or "दूसरा" (one run each), makes the department exactly "East Central Railway" in both texts.
  - A stub suggestion containing "/" with no options gives the D-60 department prompt. Fewer than two valid options gives the D-71 behaviour.
  - On the preview with real Claude, no screen shows a department containing "/" or " or ".
- **AC-162 [cut 2]:** In both modes, on the information-path read-back:
  - "दफ़्तर बदलें / Change the office" is shown; it is not shown on the stuck path;
  - from S2, tapping it, then typing "East Central Railway", gives a read-back with that department and the same questions, without Start again; the case panel, the output texts, My RTIs and the .ics use the new department;
  - the C8 rows give their expected results;
  - "nagar nigam Lucknow" as the new department gives the D-7e screen; "pata nahi" returns to the read-back with the department unchanged;
  - "number badlo" gives the §3.11.6 Start-again message word for word, and the draft is unchanged.

**PF grievance help**

- **AC-163:** In both modes, on the W-A output:
  - the order block is directly above the summary card, word for word;
  - line 2 contains "{N} दिन में" / "in {N} days" only if research.md records N with a source [cut 4: never];
  - the D-3 file-today line is absent, and AC-30 passes.
- **AC-164 [cut 5]:** In both modes, on the W-A output:
  - the grievance block is directly below the order block, as §3.11.7;
  - its fold has no `open` attribute each time the output screen is shown;
  - with the fold closed, the copy button puts exactly the grievance text on the clipboard;
  - the grievance text equals the §3.11.7 template filled with the same facts as the RTI text, and every character is in the D-48 allowed set;
  - the portal name and URL match research.md, and the "not checked" line is shown while research.md marks them unverified;
  - if research.md records a limit for the field, a unit test shows the text within it with a 100-character office, a 30-character claim number, Form 10C, a full date, a 9-digit amount, a UAN, and "rejected 9 times" with a rejection date.
- **AC-165 (checked only if item 5 is cut):** On the W-A output, no grievance block is shown, and order line 1 is the §3.11.7 fallback wording.
- **AC-166:** In both modes, the N-1 output and the AC-107 output show no order block and no grievance block, and the D-3 file-today line is shown. The N-1 texts are the D-1 template with that case's values.

**Regression**

- **AC-167:** After this round, AC-1 to AC-143 pass in no-key mode, read as at the start of §7 and with the AC-145 amendments. AC-48 and AC-144 are not re-checked. This replaces AC-124 and AC-145 as the regression check. LLM and STT criteria are checked only where keys are set. These amendments apply:
  - **AC-18:** read-back also shows and speaks the §3.11.2 lines and the §3.11.5 sentences, when given.
  - **AC-23, AC-39:** the `pf` text and questions follow §3.11.2; other cases add the §3.11.5 sentences when given.
  - **AC-25:** also covers the UAN, amount, count and rejection date, after §3.11.4 number-form conversion.
  - **AC-35, AC-112:** the stop comes right after the story (§3.11.3).
  - **AC-52:** as AC-160, if shipped.
  - **AC-86:** after the date, the UAN and EPFO office prompts are shown (AC-154). The number is still never asked.
  - **AC-87:** after both buttons are tapped, the UAN and EPFO office prompts come before read-back.
  - **AC-88:** the run answers the Passport Seva Kendra prompt with "pata nahi".
  - **AC-113:** with AC-162 shipped, the message is the §3.11.6 wording.
  - **AC-141, AC-143:** Run P1 taps "I don't have this" on both identifier prompts. The Run P1 output cap is 3400 px plus the height of the order and grievance blocks; those blocks, with the fold closed, are at most 400 px tall at 375 px wide.

**Success measure**

- **AC-168:** Every row of Appendix T gives its expected result in no-key mode on http://localhost:3000 and in Claude mode on the Vercel preview. Row W-D is run at 375×667. W-B and W-C are run with Hindi and with English chosen. qa-report.md records each row's result in each mode.

**Deliverables**

- **AC-169:** `npm test` passes with no failures. qa-report.md lists, for each of problems 1 to 5 and each of the four parts of problem 6, a test or recorded steps that fail on commit 0de8c52 and pass after the fix.
- **AC-170:** The branch has a Vercel preview URL that passes AC-49 and the Claude-mode half of AC-168. Nothing is pushed to `main` and nothing is deployed to production until Siddharth has given an explicit yes in the conversation. Production is deployed before 5 pm IST on Sun 13 Dec 2026, and then passes AC-49 and row W-A.
- **AC-171:** README.md still meets AC-45 and AC-80, and also:
  - states the positioning: get your stuck case resolved, with RTI as one lever, starting with PF;
  - describes the PF grievance help, and says that the portal details and N are unverified;
  - describes the early stop for state and city bodies;
  - no longer says the PF draft leaves out the office or amount;
  - still says no user test has run.
- **AC-172:** docs/deck/ holds the deck as HTML and as PDF. The PDF meets AC-46 and AC-47. Its extracted text contains the slide titles "Business model", "Market size", "Competition and moat" and "Risks", and the positioning in AC-171.
- **AC-173:** The business model slide's text contains:
  - that RTI drafting is free for citizens;
  - "PF resolution pack", a flat fee per case, with any price next to the word "Hypothesis";
  - PF consultants' fees as a percentage of the claim, with a source citation or "unverified" next to any fee figure;
  - a B2B per-case or monthly plan for CSCs, NGOs and legal-aid desks;
  - "No payments in the app".
- **AC-174:** In the deck, every figure has a source citation next to it or the word "unverified", and the D-12 excluded figures are absent or labelled. The deck contains the sentence "No user test has run yet." It contains no quote, result or testimonial attributed to a user or tester. The competition slide names PF consultants, agents or cyber cafes, and filing alone on the EPFO grievance portal and RTI Online, and any claim about them carries a source or "unverified".
- **AC-175:** The risks slide lists these five risks, each with this mitigation:
  - wrong grievance text: a fixed template, the read-back, and the user copies and can edit it;
  - EPFO portal changes: portal details marked unverified; the text is copied, not sent;
  - UAN privacy: not stored or logged on a server; in AI mode it goes to Anthropic with the story;
  - AI errors: the rule fallback and the §3.11.8 checks;
  - central bodies only: the early stop with the state message.

### Appendix T: walkthrough and off-script inputs (12 Dec)

Each row runs in both modes. "Text" means the English RTI text unless "Hindi" is said. "Contains" checks are exact substrings.

**Walkthrough re-run (HANDOFF.md)**

| Row | Setup | Inputs | Expected |
|---|---|---|---|
| W-A | Stuck, English, Yes | Story A. Answer the follow-up with "PUPUN00123450000098765". Accept. | The only follow-up asks for the claim number. Text contains "(application/claim number: PUPUN00123450000098765)", "for Rs 48000", "(EPFO office: Pune)", "My UAN is 100234567890." and "It was rejected 2 times."; "100234567890" appears only in the UAN sentence; no "It has not been decided yet."; questions R1–R4. The Hindi text has the matching parts. The order block is shown, and (cut 5) the grievance text contains the same five facts. |
| W-A-corr | From S1 | 1. "That number is my UAN, not the claim number. Also the claim was rejected twice, it is not undecided." 2. "remove the claim number" 3. "change the number to PUPUN00123450000098765" | After 1: "My UAN is 100234567890.", no claim-number part, "It was rejected 2 times.", R1–R4. After 2: no D-7h message, text unchanged. After 3: "(application/claim number: PUPUN00123450000098765)". |
| W-B | Information, Hindi; then English | Story B | AC-146. |
| W-C | Information, Hindi; then English | Story C. No-key: type "East Central Railway" at the department prompt. Claude: accept the suggestion, or tap "East Central Railway" if options show. Then (cut 2) tap "Change the office" and type "Northern Railway". | The department in both texts contains no "/" and no " or ". After the change: department "Northern Railway", same questions, no Start again. |
| W-D | Stuck, Hindi, No, 375×667 | Story D. Answer the date or year prompt with "जनवरी 2026". Tap "I don't have this" at the passport file number prompt. Type "Lucknow" at the Passport Seva Kendra prompt. Say "ठीक है". | Text contains "January 2026", "Details to identify my application: Passport Seva Kendra: Lucknow." and "Police verification has been completed.", in that order, before "It has not been decided yet." Hindi contains "पुलिस वेरिफिकेशन पूरा हो चुका है।". The number row shows "Don't have one". AC-158 and AC-159 pass in this run. |

**Base states**

| Row | Setup | Inputs | State at read-back |
|---|---|---|---|
| S1 | Stuck, English, Yes | "I applied in March 2025, my PF claim is stuck, my claim number is 100234567890, Pune office, amount 48000 rupees." | No follow-up. Claim number 100234567890, no UAN, pending, office Pune, Rs 48000, March 2025. |
| S2 | Information, English | Story C. Department "Ministry of Railways" (Claude: "No, I'll name it", then type it). | Department "Ministry of Railways". |

**Off-script stories**

| Row | Setup | Story and answers | Expected |
|---|---|---|---|
| P1-1 | Stuck, Hindi, Yes | "हमारी ग्राम पंचायत ने छह महीने से मेरे शौचालय का पैसा नहीं दिया।" | AC-146. |
| P1-2 | Information, English | "How much did the Indore Municipal Corporation spend on road repairs in Ward 12 in 2024?" | AC-146. |
| P1-3 | Stuck, English, No | "RTO mein driving licence ka application do mahine se atka hai" | AC-146. |
| P1-N | Information, English | "How many beds are vacant in AIIMS, a government hospital in Delhi?" | Not stopped: the department prompt or the D-71 confirm appears. |
| P2-1 | Stuck, English, Yes | "My EPF final settlement claim for Rs 1,20,000 in Form 19 was rejected 3 times by the Noida PF office. I applied on 10 June 2025. UAN 101234567890, claim ID UPNOI00123450000012345." | No follow-up. Text contains "(Form 19)", "10 June 2025", "(application/claim number: UPNOI00123450000012345)", "for Rs 120000", "(EPFO office: Noida)", "My UAN is 101234567890." and "It was rejected 3 times."; R1–R4. |
| P2-2 | Stuck, English, Yes | "PF ka paisa nikalne ke liye August 2025 mein claim dala tha, 35000 rupaye ka. Mera UAN 1002 3456 7890 hai. Do baar reject ho gaya, koi reason nahi bataya. Delhi wale office mein hai." Tap "I don't have the claim ID". | The only follow-up asks for the claim number; no identifier prompt. Text contains "August 2025", "for Rs 35000", "(EPFO office: Delhi)", "My UAN is 100234567890." and "It was rejected 2 times."; the claim ID is under "Not given". |
| P2-3 | Stuck, Hindi, Yes | "मैंने जनवरी 2026 में पीएफ क्लेम लगाया था, तब से पेंडिंग है। पचास हज़ार रुपये का है, लखनऊ ऑफिस में। मेरा यूएएन 100987654321 है।" Answer "पता नहीं". | The only follow-up asks for the claim number. Text contains "for Rs 50000", "My UAN is 100987654321." and "It has not been decided yet.", with the D-1 questions and no office part. Hindi contains "₹50000" and "(EPFO दफ़्तर: लखनऊ)". AC-156. |
| P4-1 | Stuck, English, No | "I applied for my passport renewal in February 2026 at the Lucknow Passport Seva Kendra. Police verification is done but I have not received the passport." Tap "I don't have this". | The only identifier prompt is the file number. Text contains "Details to identify my application: Passport Seva Kendra: Lucknow." and "Police verification has been completed." |
| P4-2 | Stuck, English, No | "Passport ke liye 5 March 2026 ko apply kiya tha, police verification abhi tak nahi hua, teen mahine ho gaye." Tap "I don't have this" (file number). Type "Ghaziabad" (Passport Seva Kendra). | Text contains "Passport Seva Kendra: Ghaziabad" and "Police verification has not been done yet.", and not "has been completed". |
| P4-3 | Stuck, Hindi, No | "मेरा इनकम टैक्स रिफंड नहीं आया। जुलाई 2025 में रिटर्न भरा था और ई-वेरिफाई भी कर दिया था।" Type "2025-26" (assessment year). | Text contains "Details to identify my application: Assessment year: 2025-26." and "I have e-verified the return." Hindi contains "मैंने रिटर्न ई-वेरिफाई कर दिया है।" |
| N-1 | Stuck, English, Yes | "I booked a speed post on 3 November 2026 and it never reached. Receipt number EE123456789IN." Answer any date prompt with "3 November 2026". | Post office case. Text contains "EE123456789IN" and "3 November 2026", with the D-1 questions; AC-166. |

**Corrections (from S1; C8 from S2).** Forms: EN English, HL Hinglish in Latin, HD Hinglish in Devanagari, HI Hindi.

| Row | EN | HL | HD | HI | Expected |
|---|---|---|---|---|---|
| C1 | That number is my UAN, not the claim number. | woh number mera UAN hai, claim number nahi | वो नंबर मेरा यूएएन है, क्लेम नंबर नहीं | वह संख्या मेरा यूएएन है, दावा संख्या नहीं | "My UAN is 100234567890."; no claim-number part |
| C2 | Remove the claim number. | claim number hata do | क्लेम नंबर हटा दो | दावा संख्या हटाइए | no claim-number part; the claim ID under "Not given" |
| C3 | It was rejected, not pending. | claim reject ho gaya tha, pending nahi hai | क्लेम रिजेक्ट हो गया था, पेंडिंग नहीं है | दावा खारिज हो गया था, लंबित नहीं है | "It was rejected."; R1–R4; no "It has not been decided yet." |
| C4 | Change the office to Nashik. | office Pune nahi, Nashik hai | ऑफिस पुणे नहीं, नासिक है | दफ़्तर बदलिए, नासिक है | EN, HL: "(EPFO office: Nashik)". HD, HI: Hindi has "(EPFO दफ़्तर: नासिक)"; AC-156 |
| C5 | Change the amount to 52,000. | amount 52 hazaar hai | अमाउंट बावन हज़ार है | राशि बावन हज़ार रुपये है | "for Rs 52000" |
| C6 | Change the date to 15 April 2025. | date 15 April 2025 kar do | डेट पंद्रह अप्रैल दो हज़ार पच्चीस है | तारीख़ पंद्रह अप्रैल दो हज़ार पच्चीस कर दीजिए | "15 April 2025" |
| C7 | My UAN is 1002 3456 7891. | UAN badlo, 100234567891 | यूएएन बदलो, एक शून्य शून्य दो तीन चार पाँच छह सात आठ नौ एक | मेरी यूएएन संख्या 100 234 567 891 है | "My UAN is 100234567891." |
| C8 [cut 2] | Change the office to East Central Railway. | office badlo, East Central Railway | ऑफिस बदलना है (then type "East Central Railway") | विभाग बदलिए (then type "East Central Railway") | department "East Central Railway"; same questions; no Start again |
