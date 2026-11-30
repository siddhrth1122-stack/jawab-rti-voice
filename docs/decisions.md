# Product decisions for Jawab (RTI by voice)

Written by the product manager on 28 Nov 2026. Siddharth's prompt gives the product manager every item marked "PM decides", and his round-1 answer 7 adds every edge case not on his list. Each entry gives the decision, the reason and the source. "research.md §n" means /Users/siddharthprakash/Desktop/RTI/docs/research.md, section n. Anything that rests on research not yet verified is marked **unverified**. Items Siddharth decides are not decided here. They are listed under Open questions in spec.md.

---

## D-1. RTI question wording, and whether the set is fixed or adapted

> 29 Nov: the wording of English question 3 is changed by D-48 ("Citizens Charter", no apostrophe).
> 30 Nov: amended for the information path only by D-61. The stuck path is unchanged.

**Decision.** The set is fixed: the same four questions for every case. Only these parts change per case:
- the slots: public authority, ministry or department, service name, application or claim number, application date;
- any question the user removes during correction (D-2). At least one question must remain.

The app never adds a question of its own. The text is built from the same template in no-key mode and in LLM mode. In LLM mode the LLM only extracts facts, chooses the table row, words the follow-up questions and interprets corrections. It does not write the RTI text.

"Daily progress" in the starting set is reworded as "date-wise progress", the usual RTI wording.

English template:

```
To,
The Central Public Information Officer,
{public_authority}, {ministry_department}

Subject: Request for information under Section 6(1) of the Right to Information Act, 2005

Sir/Madam,
I applied for {service_en}{ on {date}}{ (application/claim number: {number})}. It has not been decided yet. Please provide the following information:

1. The current status of my above application, and the date-wise progress made on it from the date of receipt to the date of your reply, including the movement of the file.
2. The names and designations of the officers who handled my application at each stage.
3. The time limit prescribed for this service under your citizen's charter or the applicable rules, with a copy of the relevant page.
4. The action taken, if any, on the delay in deciding my application beyond that time limit, and the name and designation of the officer responsible for deciding it.

If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.
```

Hindi template:

```
सेवा में,
केंद्रीय जन सूचना अधिकारी,
{public_authority}, {ministry_department}

विषय: सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना हेतु आवेदन

महोदय/महोदया,
मैंने{ {date} को} {service_hi} के लिए आवेदन किया था{ (आवेदन/दावा संख्या: {number})}। इस पर अब तक निर्णय नहीं हुआ है। कृपया निम्नलिखित सूचना प्रदान करें:

1. मेरे उपरोक्त आवेदन की वर्तमान स्थिति, तथा आवेदन प्राप्ति की तारीख से आपके उत्तर की तारीख तक उस पर हुई तारीख-वार प्रगति, फ़ाइल की आवाजाही सहित।
2. उन अधिकारियों के नाम और पदनाम जिन्होंने प्रत्येक चरण पर मेरे आवेदन पर कार्य किया।
3. आपके नागरिक चार्टर या लागू नियमों के अंतर्गत इस सेवा के लिए निर्धारित समय-सीमा, संबंधित पृष्ठ की प्रति सहित।
4. उस समय-सीमा से अधिक हुई देरी पर की गई कार्रवाई, यदि कोई हो, तथा मेरे आवेदन पर निर्णय लेने के लिए उत्तरदायी अधिकारी का नाम और पदनाम।

यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।
```

Rules for filling the templates:
- A part in `{ }` that contains a missing fact is left out entirely. No blank, no placeholder, no "N/A".
- The date is written at the precision the user gave (for example "मार्च 2026" or "March"). A missing year, day or month is never filled in.
- When questions are removed, the remaining ones are renumbered 1, 2, 3...
- `{date}` covers both forms: a full date ("12 मार्च 2026 को") and a month only ("मार्च 2026 में"). The developer uses "में" in place of "को" when no day is given.

**Reason.**
- The RTI Act prescribes no format (research.md §1).
- The structure follows the common templates: addressed to the CPIO, a subject line citing Section 6(1), numbered items, and a Section 6(3) transfer line (research.md §1: Vikaspedia, IIT Guwahati).
- Question 3 follows the Vikaspedia "citizen's charter" wording. Question 2 had to be drafted because no sample asks for officers' names (research.md §1).
- A fixed set behaves the same in no-key and LLM mode, can be tested exactly, and cannot introduce facts the user did not say.

The Hindi wording is the product manager's own draft and has not been reviewed by a native legal-Hindi reader (see spec.md Open questions).

---

## D-2. Confirmation phrases and the correction flow

> 29 Nov: a read-back accept button (P2) acts as an accept phrase (D-45). Replies can also be typed (D-46).

**Decision.**

Accept phrases. After trimming, lower-casing and removing punctuation, the reply matches one of these exactly or begins with one:
- theek hai / thik hai / ठीक है
- haan / हाँ / हां
- sahi hai / सही है
- bilkul / बिल्कुल
- ok / okay / ओके
- yes

Corrections. Any other reply is treated as a correction. A correction can do one of the following:
- change the application or claim number;
- change the date;
- change the case, choosing another row of the authority table;
- remove one question by its number (ek/do/teen/chaar, 1–4, पहला/दूसरा/तीसरा/चौथा).

Removing the last remaining question is refused.

In no-key mode, a correction is recognised by these keywords:
- number / नंबर / संख्या for the number;
- date / tareekh / तारीख or a month name for the date;
- office / vibhag / विभाग or any table keyword for the case;
- sawal / सवाल / question plus a number, together with hatao / हटाओ / remove, for removing a question.

In LLM mode the LLM maps the reply onto the same four operations and nothing else.

After each understood correction, the app shows the updated draft and reads it back in Hindi. There is no limit on the number of correction rounds.

**Reason.**
- Step 4 names "theek hai". The other phrases are common Hindi and English ways of saying yes.
- Limiting corrections to the slots and to removing a question keeps the text free of anything the user did not say (behaviour rule) and makes no-key mode workable.

**Amendment (28 Nov overnight, product manager via main session):** an accept phrase does not count as a yes when the next word is a negation (नहीं, nahi, nahin, मत, mat, no, not). Example: "बिल्कुल नहीं" is not a yes. "न" is deliberately not a negation here: "ठीक है न" is a tag question ("it's fine, right?") and stays a yes (review B1, 29 Nov). Fixes known issue K2 in assumptions.md.

---

## D-3. What day 30 counts from

**Decision.**
- Day 0 is the date (Asia/Kolkata) on which the user downloads the .ics file.
- The output screen tells him to file on RTI Online the same day.
- The .ics holds one all-day event dated day 0 + 30, with an alarm at 09:00 that day.
- The event text says:
  - the reply was due within 30 days of filing;
  - if no reply has come, he can file a first appeal from the next day, within 30 days;
  - if he filed on a later date, the dates move by the same number of days.
- The text names the public authority.

**Reason.**
- The CPIO must reply within 30 days of receiving the request. No reply counts as a deemed refusal, and a first appeal lies from day 31, within 30 days (research.md §1).
- The app cannot know the actual filing date, because filing is manual and out of scope.
- Using the download date and telling him to file that day needs no extra input and no stored data.

---

## D-4. Whether the RTI text includes the applicant's name and address

**Decision.** No. The RTI text has no name, address, phone number or signature block. The filing instructions tell the user to enter these in the RTI Online form fields.

**Reason.**
- RTI Online collects personal details in its own form fields, separate from the request text (research.md §2).
- Leaving them out means the app never asks for, holds or sends personal identity data. It also adds no follow-up questions beyond the three in step 2.

---

## D-5. Authority table fields and the cases in it

**Decision.** The table has eight central cases. Each row has these fields:
- `id`
- `label_hi`, `label_en` (case name shown to the user)
- `keywords` (Roman and Devanagari, matched case-insensitively in no-key mode)
- `ministry_department` (exactly as listed on RTI Online)
- `public_authority` (exactly as listed on RTI Online)
- `service_hi`, `service_en` (used in the template)
- `number_label_hi`, `number_label_en` (what the follow-up question calls the reference number)
- `verified_on` (date checked on RTI Online)

| id | Case | Ministry / Department (portal) | Public Authority (portal) | Example keywords |
|---|---|---|---|---|
| pf | PF claim, withdrawal, transfer or EPS pension | Ministry of Labour & Employment | Employees Provident Fund Organisation | pf, epf, epfo, provident, eps, पीएफ, भविष्य निधि |
| passport | Passport | Ministry of External Affairs | MEA - Consular, Passport & Visa Division (CPV) | passport, पासपोर्ट |
| itr | Income tax refund | Department of Revenue | Central Board of Direct Taxes | income tax, itr, aaykar, आयकर, tax refund, टैक्स रिफंड |
| civil_pension | Central government civil pension | Department of Expenditure | Central Pension Accounting Office | cpao, ppo, sarkari pension, केंद्र सरकार पेंशन |
| nps | National Pension System | Department of Financial Services | Pension Fund Regulatory and Development Authority | nps, national pension, pfrda, एनपीएस |
| esi | ESI claim or benefit | Ministry of Labour & Employment | Employees State Insurance Corporation | esi, esic, ईएसआई |
| aadhaar | Aadhaar enrolment or update | Ministry of Electronics & Information Technology | Unique Identification Authority of India | aadhaar, aadhar, uidai, आधार |
| post | Post office (savings, money order, speed post) | Department of Posts | Department of Posts | post office, dak ghar, speed post, money order, डाकघर |

If a story says only "pension" and matches no other keyword, it is ambiguous between `pf`, `civil_pension` and `nps`. The app resolves it with the "which office or department" follow-up (D-7d).

Rows considered and left out:
- **Department of Pensions & Pensioners Welfare:** it handles pension policy and grievances, not processing of a person's pension.
- **Department of Ex-Servicemen Welfare:** service pensions are processed elsewhere, so it is a likely misroute.

**Reason.**
- All eight authorities were verified on RTI Online's "Query for CPIO Details" page on 28 Nov 2026 (research.md §2 table).
- These eight cover the user's examples (PF, passport, tax refund, pension) plus common central services.
- Income tax refunds are processed at CPC Bengaluru, which is not a separate public authority on the portal, so CBDT (the listed parent) is used. The Section 6(3) transfer line covers misrouting (research.md §2).

---

## D-6. The "ready-to-file" check

> 29 Nov: check 6 (RTI Online characters, English text only) is added, and the 3000-character cap is confirmed (D-48).
> 29 Nov (walkthrough): after "No" to the number question, the number is not listed under "Not given" (D-53).

**Decision.** A draft is ready to file only when all of these hold:
1. Exactly one table row is selected.
2. The user has accepted the draft with an accept phrase (D-2).
3. Neither the Hindi nor the English text contains a `{` or `}` character or any unfilled slot.
4. Neither text is longer than 3000 characters.
5. At least one question remains.

If any check fails, the output screen shows "Ready to file: No" and names the failed check(s), and the copy buttons stay enabled. If all pass, it shows "Ready to file: Yes".

If the number or the date is missing, the draft can still be ready to file. The screen then lists the missing facts under "Not given", with a note that he can add them in the portal text box before submitting.

**Reason.**
- These are the conditions under which the pasted text is complete and goes to the right central authority.
- The 3000-character cap is **unverified**. research.md §2 says the live form limit was not checked. If the developer or QA confirms a different limit on the live form, that limit replaces 3000, and this entry must be updated.

---

## D-7. Edge-case behaviour

All messages are shown on screen in Hindi with English underneath. Messages marked "spoken" are also read aloud in Hindi when a Hindi voice is available.

**a. Microphone permission denied.** (29 Nov: the flow can now continue by typing, D-46. The next-step override is reissued in D-43.)
- The app shows: "माइक की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में इस साइट के लिए माइक चालू करें, फिर दोबारा कोशिश करें। / Microphone permission was denied. Allow the microphone for this site in your browser settings, then try again."
- A "Try again" button re-requests permission.
- The flow does not continue without the microphone. There is no typed input.
- Reason: input is voice by definition, and typed input was not requested.

**b. Empty or garbled speech-to-text result.**
- Every transcript is shown on screen.
- If the transcript is empty, or has fewer than 2 words after trimming, the app says (spoken): "माफ़ कीजिए, सुनाई नहीं दिया। फिर से बोलिए। / Sorry, I didn't catch that. Please speak again."
- This does not count as one of the three follow-up rounds.
- A transcript with words that are wrong is handled by the normal flow: the user sees it and can speak again, or correct it at read-back.
- Reason: "garbled" cannot be detected reliably, so the objective test is empty or under 2 words. The visible transcript covers the rest.

**c. No Hindi voice in the browser.**
- If `speechSynthesis.getVoices()` has no voice with a `hi` language tag, the app shows: "इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है, सवाल स्क्रीन पर पढ़ें। / No Hindi voice in this browser; read the questions on screen."
- Every spoken prompt is shown as text in any case. The app does not read Hindi text with a non-Hindi voice.
- Reason: Hindi voice availability depends on browser and OS (research.md §4).

**d. A case that matches no row in the table.**
- The app uses its "which office or department" follow-up, which counts as a round.
- If no row matches after three rounds, no draft is made. The app says (spoken) that Jawab handles only these cases for now, and lists the eight `label_hi`/`label_en` values.
- The screen shows a "Start again" button.
- Reason: making up an authority would break the "never invent a fact" rule.

**e. A case that sits with a state body.** (29 Nov walkthrough: a line on state portals and filing by post is added under the message, D-58.)
- Applies when no central row matches and the story contains a state keyword:
  - ration / राशन
  - bijli / बिजली / electricity
  - zameen / जमीन / khasra / patwari / tehsil / तहसील
  - police / पुलिस / FIR
  - nagar nigam / नगर निगम / municipal
  - vridha pension / वृद्धा पेंशन
  - jaati praman / caste certificate
  - rajya / राज्य / state government
- The app then says (spoken): "यह राज्य सरकार का मामला लगता है। Jawab अभी केवल केंद्र सरकार के विभागों के लिए RTI बनाता है, और RTI Online पर राज्य के आवेदन वापस कर दिए जाते हैं। / This looks like a state government matter. Jawab drafts RTIs for central bodies only, and RTI Online returns state applications."
- No draft is made, and the screen shows "Start again".
- If a central row also matches, the central row is used.
- Reason: RTI Online returns state applications without refunding the fee (research.md §2). State portals are out of scope.

**f. The user speaks English or another language.**
- Hindi, Hinglish and English input are all accepted. Table keywords include English, and follow-up questions are always in Hindi.
- Input is treated as another language when either holds:
  - the transcript has letters outside Devanagari (U+0900–U+097F) and Latin;
  - Wispr Flow returns a `detected_language` other than `hi` or `en`.
- In that case the app says (spoken): "अभी कृपया हिंदी या अंग्रेज़ी में बोलिए। / For now, please speak in Hindi or English." It does not count as a round.
- Reason: the target user speaks Hindi or Hinglish. Chrome recognition set to `hi-IN` may turn other languages into Devanagari, which this test cannot catch. Such input falls through to (b) or (d).

**g. Two stuck applications described at once.**
- Applies when the story matches two or more table rows (or, in LLM mode, the LLM reports two or more applications).
- The app asks (spoken), naming them: "आपने दो मामले बताए: {A} और {B}। एक RTI में एक ही मामला होगा। पहले कौन सा?" ("You described two cases: {A} and {B}. One RTI covers one case. Which first?")
- This counts as one follow-up round. The draft covers only the chosen case. After the output, "Start again" lets him do the other one.
- Reason: one RTI goes to one public authority on RTI Online (research.md §2).

**h. A correction the app cannot understand.**
- The app says (spoken): "माफ़ कीजिए, समझ नहीं आया। आप नंबर, तारीख़, विभाग बदल सकते हैं या किसी सवाल को हटा सकते हैं। या 'ठीक है' बोलिए। / Sorry, I didn't understand. You can change the number, date or department, or remove a question. Or say 'theek hai'."
- The draft stays unchanged. After two such replies in a row, the screen also says the text can be edited in the RTI Online text box after pasting.
- Reason: D-2 has only four correction operations, and saying them out loud helps the user.

**i. (Unlisted) Browser has no speech recognition and no Wispr Flow key is set.** (29 Nov: the type box stays enabled, D-46. The next-step override is reissued in D-43.)
- The hold button is disabled and the screen shows: "Speech to text: key not set. इस ब्राउज़र में आवाज़ पहचानने की सुविधा नहीं है, Chrome में खोलें। / This browser cannot recognise speech; open it in Chrome."
- Reason: this is the only case where speech input stops working for lack of a key. Siddharth asked for "key not set" to appear only where a feature stops working (round-2 answer 3).

**j. (Unlisted) LLM call fails or takes longer than 15 seconds.**
- That step is done by the rule-based logic, and the flow continues.
- The server logs the failure, without any transcript text.
- Reason: no-key mode already covers every step.

**k. (Unlisted) Wispr Flow call fails.**
- The app asks the user to speak again. If Chrome speech recognition is available, that attempt and the rest of the session use it. If not, the error message is shown with "Try again".
- Reason: Wispr Flow access is approval-only and its limits are not published (research.md §3, **unverified** behaviour).

**l. (Unlisted) The user says he doesn't know a fact.** (29 Nov: the same result can also come from an on-screen button, D-45, or from answering "No" up front for the number, D-44.)
- Covers "pata nahi", "yaad nahi", पता नहीं, याद नहीं, "don't know" and "don't remember".
- The fact is marked not given and is not asked again.
- Reason: the user should not be asked again for something he has said he doesn't have.

**m. (Unlisted) Long recording.**
- Recording stops on its own after 120 seconds.
- Reason: this is well under Wispr Flow's stated 6-minute and 25 MB limits (research.md §3).

**n. (Unlisted) Fee exemption.**
- Under the Rs 10 fee, the output screen adds one line: "BPL card holders pay no fee; tick BPL on RTI Online and upload the BPL card or certificate."
- Reason: RTI Rules 2012 (research.md §1).

---

## D-8. LLM provider

**Decision.**
- Provider: Anthropic Claude API, with the key read from `ANTHROPIC_API_KEY`.
- Model: the architect chooses it and records it in architecture.md. The code reads it from `ANTHROPIC_MODEL`, falling back to a default in code when unset.
- The key is used only on the server.

**Reason.** Siddharth has Claude API credits and chose it instead of a local LLM (round-1 answer 2; research.md §5).

---

## D-9. Live link hosting

**Decision.**
- First choice: Koyeb, on its free instance, deploying the same Docker image as docker-compose.yml.
- If Koyeb's pricing page at sign-up shows that its free instance sleeps, or asks for payment, use Render's free web service instead. Wake it by opening the link just before submitting, and accept cold starts during evaluation.
- Siddharth creates the hosting account himself and enters `ANTHROPIC_API_KEY`, plus the Wispr Flow key if he gets one, in the host's environment settings. Nobody pastes keys into chat.

**Reason.**
- Links are checked within about a minute of submitting, and a failed check returns the entry to draft (prompt). A host that sleeps risks failing that check.
- Koyeb is said to have no sleep mode. Render's free tier sleeps after 15 minutes (research.md §6).
- Both give HTTPS, which the microphone needs (research.md §4).
- **Unverified:** the free-tier terms come from third-party comparisons, not the pricing pages (research.md §6).

---

## D-10. Whether recordings and transcripts are stored

**Decision.**
- Nothing is stored. There is no database.
- Audio is passed to speech-to-text and is not written to disk or logs. Transcripts and drafts exist only in the browser page and are gone on reload.
- Server logs contain no audio, transcript or draft text.
- The main screen shows one line: "Jawab कुछ भी सेव नहीं करता। आपकी आवाज़ Google (Chrome) या Wispr Flow को, और AI मोड में टेक्स्ट Anthropic को जाता है। / Jawab saves nothing. Your voice goes to Google (Chrome) or Wispr Flow, and in AI mode the text goes to Anthropic."

**Reason.**
- No feature needs storage.
- Chrome sends audio to Google (research.md §4), and Wispr Flow and Anthropic receive data when their keys are set, so the user should be told.

---

## D-11. Where "finish" ends in the success measure, and the time limit

**Decision.** A tester finishes when he does all of these without help from anyone:
1. reaches the output screen with "Ready to file: Yes";
2. presses a copy button;
3. downloads the .ics file.

All of this must happen within 10 minutes of first pressing the hold button. Filing on RTI Online and paying the fee are not part of "finish", because filing is out of scope and the fee is the citizen's own payment.

Success is all 5 of 5 testers finishing. The test runs 2–13 Dec 2026, and only if the entry is shortlisted (round-1 answer 6).

**Reason.**
- These steps are the last ones the app controls.
- 10 minutes is a product-manager choice (an assumption, not data). It allows three follow-up rounds and a correction with room to spare.

---

## D-12. The market funnel

**Decision.** The deck builds the funnel in these stages. Every number carries its citation, and every step that is not data is labelled "Assumption:".

1. **Online population.** 958 million active internet users in 2025, 548 million of them rural (IAMAI-Kantar Internet in India 2025; research.md §7, verified).
2. **Scale of central services where applications get stuck** (proxies, not counts of stuck applications):
   - EPFO settled 5.08 crore claims in FY 2024-25, with a settlement ratio of 70.7%. That ratio is defined as claims settled divided by claims received, as of 7 Mar 2025, per a Lok Sabha reply. The rejection rates of 0.21% (regional offices) and 1.11% (employers) use a different definition, and the deck says so (research.md §7).
   - 1.5 crore passport services were delivered in 2025 (MEA; research.md §7, verified).
   - 26,45,869 CPGRAMS grievances were redressed in 2024 (PIB; research.md §7, verified). A Rajya Sabha reply gives a different count, 28,33,836, and the deck notes it.
3. **People who already use RTI.** An estimated 40–60 lakh RTI applications a year. This is a contested estimate, not an official total; other estimates range from 53–56 lakh to 75–80 lakh (research.md §7). Under 3% of citizens have ever filed one (cumulative, ThePrint; partly verified).
4. **Serviceable users.** Hindi or Hinglish speakers with a stuck central application, online on a phone or laptop. Any share used here is labelled "Assumption:" unless a cited source is found before the deck is built.
5. **First-year target.** Labelled "Assumption:", with the reasoning written next to it.

These figures are excluded unless they are verified from the primary source before the deck is built, in which case they are cited from it:
- 1.86 lakh first appeals in 2024-25;
- EPFO 796 lakh filed / 174 lakh rejected;
- 57% preferring Indian-language content.

None of them was verified (research.md §7). The 3.85 lakh pending figure may be used only with its scope labelled "unverified scope" (research.md §7, partly verified).

**Reason.** Siddharth's rules are: no invented numbers, every figure cited, every assumption labelled, and the EPFO definition stated (prompt).

---

## D-13. Who records the demo video

**Decision.**
- Siddharth records the screen and his own live voice run, and uploads it to his own YouTube account as public or unlisted.
- Claude writes the script and shot list, which covers all six steps in 3 minutes or less.
- The demo may use Chrome speech recognition (round-2 answer 2).

**Reason.** The video needs a live Hindi voice run and a YouTube account, and only Siddharth can provide either.

---

## D-14. Language of the RTI text (interim position for the build)

> 29 Nov: both texts stay. The English text is the one for RTI Online, and the Hindi text is labelled for post or printing only (D-48).

**Decision.** The output screen shows the finished RTI text in both Hindi and English, each with its own copy button.

**Reason.**
- Siddharth: "RTI can come from both" (round-1 answer 1).
- He will make the final language choice once a draft exists, and that stays an open question in spec.md.

---

## D-15. "Key not set" display

**Decision.** "key not set" appears only for a feature that stops working because a key is missing. With no keys:
- speech to text uses Chrome without a message;
- follow-up questions and drafting use rule-based mode without a message.

The only "key not set" case in this build is D-7i.

**Reason.** Siddharth's round-2 answer 3.

---

D-16 to D-23 were added on 28 Nov 2026 to answer the designer's eight questions. Siddharth said: "Let the product manager decide all of that, but the design is something which should be very compelling and minimalistic."

## D-16. Design system and styling approach

> 29 Nov: the 480 px one-column rule no longer applies to the follow-up and read-back screens at 768 px and wider (D-47). The button is tap-to-speak (D-43).

**Decision.**
- **Stack.** Plain HTML, one hand-written CSS file and vanilla JavaScript. No CSS or UI framework, no build step for styles, and no fonts, icons or scripts loaded from a CDN. Icons, such as the microphone, are inline SVG.
- **Principles for the designer to define:**
  - **Phone first.** One column, at most 480 px of content width, centred on a laptop. Every screen works at 360 px wide with no sideways scrolling.
  - **One focal element.** The hold-to-speak button is the largest element on every voice screen: a circle at least 160 px across, centred in the lower half of the screen within thumb reach. Its state (ready, listening, thinking, speaking, disabled) is shown by colour and a text label, never by colour alone.
  - **One screen, one task.** Only the current prompt, the latest transcript and the button are visible. Earlier turns are not shown as a chat log.
  - **Type.** A system font stack with Devanagari fallbacks (for example `system-ui, "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`). Body text is at least 18 px, with line height 1.6 for Devanagari. Use at most three sizes: body, prompt and heading. Hindi sits above its English line, and the English line is a smaller size.
  - **Colour.** A light neutral background, near-black text, one accent colour for the button and primary actions, and one colour for errors. All text meets WCAG AA contrast of 4.5:1. The designer chooses the exact values.
  - **Spacing.** A single 8 px scale.
  - **Touch targets.** Every tappable element is at least 48 × 48 px.
  - **No decoration.** No images, illustrations, gradients or animation, except a simple pulse on the button while listening.

**Reason.**
- "Very compelling and minimalistic" (Siddharth) is best met by one bold focal control and very little else on screen.
- With no framework and no CDN, `docker compose up` and the screen work with no network fetches beyond the app itself. That fits the no-key, no-.env constraint and avoids dependency failures.
- The target user is on a phone or laptop browser (prompt).

---

## D-17. Word-for-word wording

> 29 Nov: the hold-button labels are replaced by D-43, and the AC-28 filing steps by D-48.

**Decision.** The strings below are final for the build. Where a string appears on screen, Hindi goes on top and English underneath. Only the Hindi line is spoken. Strings already fixed in D-7 or D-10 are not repeated. All Hindi here is the product manager's draft and has not been reviewed by a native legal-Hindi reader, the same status as D-1 (spec.md Open question 7).

**AC-6 legal notice:** "Jawab आपका RTI आवेदन ड्राफ़्ट करता है। यह कानूनी सलाह नहीं देता। / Jawab drafts your RTI application. It does not give legal advice."

**D-7d no-match message (spoken):** "माफ़ कीजिए, यह मामला अभी Jawab में नहीं है। Jawab अभी इन आठ मामलों के लिए RTI बनाता है: {eight label_hi values, comma-separated}। / Sorry, Jawab does not handle this case yet. Jawab drafts RTIs for these eight cases: {eight label_en values, comma-separated}." On screen, the eight cases are also shown as a list, one per line, with `label_hi` above `label_en` (values in D-18).

**D-7h / AC-22 editing note:** "RTI Online के टेक्स्ट बॉक्स में पेस्ट करने के बाद आप टेक्स्ट वहीं बदल सकते हैं। / You can edit the text in the RTI Online text box after pasting it."

**AC-21 refusal (spoken):** "कम से कम एक सवाल रहना ज़रूरी है, इसलिए यह सवाल नहीं हटाया जा सकता। / At least one question must remain, so this question cannot be removed."

**D-7k speak-again (spoken):** "आवाज़ को टेक्स्ट में बदलने में दिक्कत हुई। कृपया फिर से बोलिए। / There was a problem turning your voice into text. Please speak again."

**D-7k error when Chrome recognition is not available:** "आवाज़ को टेक्स्ट में नहीं बदला जा सका, और इस ब्राउज़र में दूसरा तरीका नहीं है। 'फिर कोशिश करें' दबाइए। / Your voice could not be turned into text, and this browser has no other way to do it. Press 'Try again'."

**Rule-based follow-up prompts (spoken).** Notes:
- `{N_hi}` / `{N_en}` is the matched row's `number_label_hi` / `number_label_en`. When no row is matched yet, it is "आवेदन या क्लेम नंबर" / "application or claim number".
- Every prompt ends with the line: "अगर याद नहीं, तो 'पता नहीं' बोलिए। / If you don't remember, say 'pata nahi'."

| Missing | Hindi | English |
|---|---|---|
| case | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है? | Please tell me which department or office your application is with. |
| number | कृपया बताइए, आपका {N_hi} क्या है? | Please tell me your {N_en}. |
| date | कृपया बताइए, आपने आवेदन किस तारीख़ को किया था? | Please tell me the date you applied. |
| case + number | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपका {N_hi} क्या है? | Please tell me which department or office your application is with, and your {N_en}. |
| case + date | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me which department or office your application is with, and the date you applied. |
| number + date | कृपया बताइए, आपका {N_hi} क्या है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me your {N_en}, and the date you applied. |
| case + number + date | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, आपका {N_hi} क्या है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me which department or office your application is with, your {N_en}, and the date you applied. |

**AC-17 pension prompt (spoken):** "कौन सी पेंशन? PF वाली (EPS) पेंशन, केंद्र सरकार की नौकरी वाली पेंशन, या NPS? / Which pension: PF (EPS) pension, central government service pension, or NPS?"

**AC-18 read-back script (spoken, Hindi only).** A sentence in `{ }` is left out when its fact is not given.
- "मैंने यह समझा: आपका मामला {label_hi} का है। यह RTI {public_authority} को जाएगा।"
- "{आपका {number_label_hi} {number} है।}"
- "{आपने {date} को आवेदन किया था।}"
- "RTI में ये सवाल होंगे।"
- Then "सवाल {n}:" followed by the full D-1 Hindi text of each remaining question.
- "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए।"

**D-3 file-today line:** "यह RTI आज ही RTI Online पर फ़ाइल करें। रिमाइंडर आज से 30 दिन बाद का है। / File this RTI on RTI Online today. The reminder is set for 30 days from today."

**D-6 "Not given" note:** "नहीं बताया गया / Not given: {missing facts}". Underneath: "अगर आपके पास यह जानकारी है, तो सबमिट करने से पहले इसे RTI Online के टेक्स्ट बॉक्स में जोड़ दें। / If you have this information, add it in the RTI Online text box before submitting." The fact names are:
- "विभाग / department"
- "{number_label_hi} / {number_label_en}"
- "आवेदन की तारीख़ / date applied"

**D-6 check display names**, used when listing failed checks:
1. "एक मामला चुना गया / One case selected"
2. "आपने ड्राफ़्ट स्वीकार किया / You accepted the draft"
3. "टेक्स्ट में कोई खाली जगह नहीं / No blanks left in the text"
4. "3000 अक्षरों के भीतर / Within 3000 characters"
5. "कम से कम एक सवाल / At least one question"

**AC-28 filing steps.** English is exact; Hindi sits above each line.
1. rtionline.gov.in खोलें और "Submit Request" चुनें। / Open rtionline.gov.in and choose "Submit Request".
2. दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें। / Read the guidelines, tick the box to accept them, and continue.
3. मंत्रालय/विभाग "{ministry_department}" चुनें, फिर लोक प्राधिकरण "{public_authority}" चुनें। / Choose the Ministry/Department "{ministry_department}", then the Public Authority "{public_authority}".
4. अपना नाम, पता, ईमेल आईडी और मोबाइल नंबर भरें। / Enter your personal details: name, address, email ID and mobile number.
5. कॉपी किया हुआ RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। / Paste the copied RTI text into the request text box.
6. ₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें। / Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.
7. सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है। / Submit, and note the registration number shown. Confirmation also comes by email and SMS.

**Labels:**

| Element | Hindi | English |
|---|---|---|
| Hold button, ready | दबाकर रखें और बोलें | Hold and speak |
| Hold button, recording | बोलिए… छोड़ने पर रुकेगा | Listening… release to stop |
| Hold button, waiting for the server | सोच रहा हूँ… | Working… |
| Hold button, app speaking | बोल रहा हूँ… दबाकर अपनी बात कहें | Speaking… hold to reply |
| Copy Hindi text | हिंदी टेक्स्ट कॉपी करें | Copy Hindi text |
| Copy English text | अंग्रेज़ी टेक्स्ट कॉपी करें | Copy English text |
| Copy success | कॉपी हो गया | Copied |
| Copy failure | कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें। | Copy failed. Select the text and copy it yourself. |
| .ics button | 30 दिन का रिमाइंडर डाउनलोड करें | Download 30-day reminder (.ics) |
| Try again | फिर कोशिश करें | Try again |
| Start again | फिर से शुरू करें | Start again |

**Reason.**
- Writing every string here stops the designer and developer from inventing wording, and lets QA check the ACs against exact text.
- The follow-up prompts list all seven combinations of missing facts, so no-key mode never builds a sentence at run time.
- The filing steps follow research.md §2.

---

## D-18. D-5 label and service values for the eight rows

> 29 Nov (walkthrough): the `pf` label_hi/label_en are replaced by D-57.

**Decision.** `service_hi` is written in the oblique form that fits "{service_hi} के लिए".

| id | label_hi | label_en | service_hi | service_en | number_label_hi | number_label_en |
|---|---|---|---|---|---|---|
| pf | पीएफ / ईपीएस पेंशन | PF / EPS pension | पीएफ दावे | a PF claim | क्लेम आईडी | claim ID |
| passport | पासपोर्ट | Passport | पासपोर्ट | a passport | पासपोर्ट फ़ाइल नंबर | passport file number |
| itr | इनकम टैक्स रिफंड | Income tax refund | आयकर रिफंड | an income tax refund | ITR पावती नंबर | ITR acknowledgement number |
| civil_pension | केंद्र सरकार की पेंशन | Central government pension | केंद्र सरकार की पेंशन | a central government pension | पेंशन केस या PPO नंबर | pension case or PPO number |
| nps | एनपीएस (राष्ट्रीय पेंशन प्रणाली) | NPS (National Pension System) | एनपीएस | an NPS request | PRAN या पावती नंबर | PRAN or acknowledgement number |
| esi | ईएसआई | ESI | ईएसआई लाभ | an ESI benefit | IP नंबर या क्लेम नंबर | IP number or claim number |
| aadhaar | आधार | Aadhaar | आधार नामांकन या अपडेट | Aadhaar enrolment or update | एनरोलमेंट आईडी (EID) या URN | enrolment ID (EID) or URN |
| post | डाकघर | Post office | डाकघर सेवा | a post office service | रसीद या खाता नंबर | receipt or account number |

**Reason.**
- Labels use the words a citizen says, such as "PF", "पासपोर्ट" and "इनकम टैक्स".
- `service_hi`/`service_en` were added here because the D-1 template needs them and D-5 listed the fields without values.
- **Unverified:** the reference-number names (claim ID, passport file number, ITR acknowledgement number, PPO, PRAN, IP number, EID/URN) come from the product manager's general knowledge, not research.md. They only label the question. Whatever number the user says is used as given (D-1).

---

## D-19. Hindi lines for the English-only strings

**Decision.** Yes, each one gets a Hindi line above it, and the English stays exactly as in the ACs:
- "Ready to file: Yes" / "Ready to file: No": "फ़ाइल करने के लिए तैयार: हाँ" / "फ़ाइल करने के लिए तैयार: नहीं"
- "Not given": "नहीं बताया गया"
- "Try again": "फिर कोशिश करें"
- "Start again": "फिर से शुरू करें"
- D-7n BPL line: "BPL कार्ड वालों को कोई फ़ीस नहीं देनी होती; RTI Online पर BPL टिक करें और BPL कार्ड या प्रमाणपत्र अपलोड करें।"
- Fee line: English "Fee: Rs 10", Hindi "फ़ीस: ₹10"
- AC-28 steps: the Hindi lines in D-17.

**Reason.** The target user reads Hindi. Keeping the English exact keeps the ACs checkable.

---

## D-20. Hold-to-speak for every reply, and pressing it while the app speaks

> 29 Nov: (a) is replaced. Speaking is tap to start and tap to stop (D-43), and typing (D-46) and on-screen buttons (D-45) are also inputs. (b) still applies, with "pressing" read as "tapping".

**Decision.**
- **(a)** Yes. The story, every follow-up answer and every accept or correct reply all use the same single hold-to-speak button. There is no other input control in the voice flow.
- **(b)** While the app is speaking, the button stays enabled. Pressing it stops the speech (`speechSynthesis.cancel()`) and starts recording at once. While the app is waiting for the server, the button is disabled and shows the "Working…" label (D-17).

**Reason.**
- One control throughout is the most minimal design and matches step 1.
- Letting the user interrupt avoids forcing him to wait through a read-back he has already understood.

---

## D-21. What read-back shows

**Decision.** Read-back shows the Hindi draft only, and speaks the D-17 script. The English draft is shown on the output screen. Every correction is applied to both texts at once.

**Reason.**
- The read-back step is spoken in Hindi, and one text on screen keeps it minimal.
- AC-20, AC-21 and AC-23 check both texts on the output screen.

---

## D-22. When "Start again" appears

> 29 Nov (walkthrough): it is also on the read-back screen (D-52).

**Decision.** "Start again" is always on the output screen, and on the no-draft screens (D-7d, D-7e). Pressing it clears all facts, transcripts and the draft, then returns to the main screen. Nothing persists (D-10).

**Reason.**
- Any user may have a second stuck application, not only one who described two at once (D-7g).
- One always-present button is simpler than a conditional one.

---

## D-23. Wispr Flow failure: "that attempt" or "the rest of the session"

**Decision.**
- After a Wispr Flow failure, Chrome speech recognition is used for the retry attempt and every later attempt until the page is reloaded. D-7k stands as written.
- This satisfies AC-43. AC-43 requires Chrome recognition for "that attempt", and the retry is the first attempt of the rest of the session. AC-43 does not require switching back to Wispr Flow afterwards.
- "Start again" (D-22) does not switch back to Wispr Flow; only a page reload does.

**Reason.**
- A failed Wispr Flow call is likely to fail again (approval-only access, unpublished limits; research.md §3, **unverified**).
- Staying on Chrome avoids a failure on every turn.

---

D-24 to D-28 were added on 28 Nov 2026 to answer the four open items in design.md §9 and the coordinator's AC-33 review. Siddharth said: "Let the product manager decide all of that."

## D-24. Read-back date wording

**Decision.** Yes. The D-1 को/में rule also applies to the D-17 read-back date sentence:
- full date (a day is given): "आपने {date} को आवेदन किया था।" (for example "आपने 12 मार्च 2026 को आवेदन किया था।");
- month only, with or without a year: "आपने {date} में आवेदन किया था।" (for example "आपने मार्च 2026 में आवेदन किया था।");
- year only: "आपने {date} में आवेदन किया था।"

The date itself is still written at the precision the user gave (D-1).

**Reason.**
- "को" with a month-only date is ungrammatical.
- D-1 already uses में for month-only dates, so the read-back stays consistent with the draft.

---

## D-25. Pension (AC-17) and two-case (D-7g) prompts: the "पता नहीं" line, and asking the other facts in the same round

> 29 Nov: these prompts also show the D-45 number and date buttons (P1) and the case buttons (P2).

**Decision.**
- **(b) Same round.** When a round includes the pension prompt or the two-case prompt, the same prompt also asks for any other missing facts, in one spoken prompt:
  1. First, the D-17 pension prompt or the D-7g two-case prompt.
  2. Then, the D-17 follow-up sentence for the remaining missing facts other than the case: the "number", "date" or "number + date" row. Because no row is chosen yet, `{N_hi}`/`{N_en}` is the generic "आवेदन या क्लेम नंबर" / "application or claim number".
  3. If neither number nor date is missing, only the pension or two-case prompt is said.

  The whole prompt counts as one round, which satisfies AC-17 and spec §3.1 ("each round asks for all currently missing facts in one prompt").
- **(a) "पता नहीं" line.** Yes, these prompts end with the D-17 line "अगर याद नहीं, तो 'पता नहीं' बोलिए। / If you don't remember, say 'pata nahi'.", like every other follow-up prompt.
- **How D-7l applies to the case.**
  - A "pata nahi" answer marks as not given only the number and/or date asked in that prompt that the answer did not supply.
  - It never marks the case as not given. If the case is still unresolved, it is asked again in the next round. When three rounds pass without a case, the D-7d no-match path applies.

**Reason.**
- Asking everything in one prompt keeps to the approved spec §3.1 and AC-17, and saves rounds out of the three allowed.
- The draft cannot be made without a case (D-6 check 1), so a "pata nahi" should not end the case question early. D-7d already covers an unresolved case.

---

## D-26. LLM-mode follow-up prompts: English line

**Decision.**
- Yes. Every follow-up prompt worded by the LLM has an English line under the Hindi, as all messages do (D-7).
- The LLM returns both lines in one structured response, with two fields: `prompt_hi` (Devanagari Hindi, spoken) and `prompt_en` (English, on screen only).
- The prompt may ask only for facts that are still missing (AC-14).
- If the response is missing either field, is not valid, or `prompt_hi` contains no Devanagari, the app uses the D-17 rule-based prompt for the same combination of missing facts (both lines) for that round. This is the same fallback as D-7j.

**Reason.**
- It keeps the screen identical in both modes, and one call returns both lines.
- The fallback means the screen never has a Hindi line without its English one.

---

## D-27. Opening line on the first screen

**Decision.** Yes. The main screen shows this line above the hold button, Hindi above English:

"अपनी अटकी हुई अर्ज़ी के बारे में बताइए: किस चीज़ के लिए आवेदन किया था, जैसे PF, पासपोर्ट, टैक्स रिफंड या पेंशन, और अब तक क्या हुआ। आवेदन नंबर और तारीख़ याद हो तो वह भी बताइए। / Tell me about your stuck application: what you applied for, such as PF, passport, tax refund or pension, and what has happened so far. If you remember the application number and date, say those too."

It is on screen only and is not spoken on page load.

**Reason.**
- The user needs to know what to say before he presses the button.
- Asking for the number and date up front can save follow-up rounds.
- Browsers usually block speech that starts without a user gesture, so it is not spoken.

---

## D-28. Read-back: on-screen text vs. AC-33

> 29 Nov (walkthrough): in English mode the accept sentence says 'yes' instead of 'theek hai' (D-54).

**Decision.**
- The designer may leave out a separate on-screen copy of the spoken question list. The Hindi draft shown on the read-back screen contains each remaining question word for word, under the same numbers.
- That choice alone does not satisfy AC-33, because the read-back script also has sentences that are not in the draft. These must be shown as on-screen text above the draft, word for word as spoken (with the D-24 date wording):
  - "मैंने यह समझा: आपका मामला {label_hi} का है। यह RTI {public_authority} को जाएगा।"
  - the number sentence, if a number is given;
  - the date sentence, if a date is given;
  - "RTI में ये सवाल होंगे।"
  - "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए।"
- Each has the English line underneath, as all messages do (D-7):
  - "I understood: your case is {label_en}. This RTI will go to {public_authority}."
  - "Your {number_label_en} is {number}."
  - "You applied on/in {date}." (on for a full date, in otherwise)
  - "The RTI will ask these questions."
  - "If everything is right, say 'theek hai'. If something needs changing, tell me."
- With these sentences on screen and the questions in the draft, every spoken sentence of the read-back is visible as text. That satisfies AC-33 ("every prompt still appears as text").

**Reason.**
- Not repeating the questions avoids showing the same text twice (D-16 minimalism).
- The case label, the "I understood" framing and the accept/correct instruction appear nowhere else, so without them a user with no Hindi voice would not know to say "theek hai".

---

D-29 to D-33 were added on 28 Nov 2026 to answer the product-manager questions in architecture.md §1 (Q3, Q6, Q7, Q8) and its §16 observation 1. Siddharth has delegated product decisions to the product manager.

## D-29. .ics SUMMARY and DESCRIPTION wording (architecture Q3)

**Decision.** The text is in both languages, Hindi first, as on every screen (D-7). It is placed into the architecture.md §9.4 structure exactly as below, and the VALARM DESCRIPTION repeats the SUMMARY.

- `{public_authority}` and `{ministry_department}` are the selected row's D-5 values.
- `{day0}` is the download date in Asia/Kolkata (D-3), written DD-MM-YYYY.
- The developer turns line breaks into `\n` and escapes the text as §9.4 says.

SUMMARY (one line):

```
RTI: पहली अपील का रिमाइंडर / RTI: first appeal reminder
```

DESCRIPTION:

```
आज आपके RTI के 30 दिन पूरे हुए, अगर आपने इसे {day0} को RTI Online पर फ़ाइल किया था।
RTI: {public_authority}, {ministry_department}
CPIO को फ़ाइल करने के 30 दिन के भीतर जवाब देना था।
अगर जवाब नहीं आया है, तो आप कल से 30 दिन के भीतर पहली अपील फ़ाइल कर सकते हैं।
अगर आपने RTI बाद की किसी तारीख़ को फ़ाइल किया था, तो ये तारीख़ें उतने ही दिन आगे खिसक जाएँगी।

Today is 30 days since your RTI, if you filed it on RTI Online on {day0}.
RTI: {public_authority}, {ministry_department}
The CPIO had to reply within 30 days of filing.
If no reply has come, you can file a first appeal from tomorrow, within 30 days.
If you filed the RTI on a later date, these dates move by the same number of days.
```

**Reason.**
- **AC-30:** the SUMMARY mentions the first appeal, and the DESCRIPTION names the public authority.
- **D-3:** the DESCRIPTION carries all three points: the reply is due within 30 days, a first appeal can be filed from the next day within 30 days, and the dates shift if he filed later.
- It is bilingual because the user reads Hindi and the ACs are checked in English.
- The reply deadline and the first-appeal window follow research.md §1.

---

## D-30. A spoken day with no month or year (architecture Q6)

**Decision.**
- The architect's proposal is confirmed. A date counts as given only if it has a month or a year. A bare day, such as "12 tareekh ko", is ignored, and the date stays missing.
- If rounds remain, the date is asked again in the next round. Nothing is filled in.
- The same rule applies in LLM mode: a date the LLM returns with neither a month nor a year is treated as missing.

**Reason.**
- D-1 never fills in a missing month or year, and a bare day ("मैंने 12 को…") does not make a usable or grammatical RTI sentence.
- Asking again uses the existing round limit and does not invent anything.

---

## D-31. The "पता नहीं" line after an LLM-worded follow-up (architecture Q7)

**Decision.**
- The architect's proposal is confirmed. The LLM is told not to write that line, so its `prompt_hi`/`prompt_en` (D-26) do not include it.
- The app adds the fixed D-17 line "अगर याद नहीं, तो 'पता नहीं' बोलिए। / If you don't remember, say 'pata nahi'." after every follow-up prompt, in both modes. That includes the D-25 pension and two-case rounds.

**Reason.**
- The wording stays exact and the same in both modes, and the LLM cannot drop the line or reword it.

---

## D-32. Telling the date he applied from other dates in no-key mode (architecture Q8)

**Decision.** The architect's rule is confirmed, with two additions.

1. **Sentence.** A sentence is the text between `।`, `.`, `?`, `!` or a line break. If the transcript has none of these, which Chrome output often does not, the whole transcript is one sentence.
2. **In the story, or in any answer to a round that did not ask for the date:**
   - A date counts as the date he applied only when its sentence contains an "applied" cue:
     - aavedan / आवेदन / application / apply / applied
     - "kiya tha" / किया था / "diya tha" / दिया था
     - jama / जमा / "bhara tha" / भरा था / "lagaya tha" / लगाया था
     - submit / "file kiya" / फ़ाइल किया
   - **Addition (a):** even with a cue, a date immediately followed by se / से / since / tak / तक / "from" never counts. These mark when something got stuck or how long it lasted, not when he applied.
   - **Addition (b):** if more than one date in the transcript qualifies, none of them counts, and the date stays missing so it is asked.
3. **In an answer to a round that asked for the date:** the first date in the answer counts, still subject to the month-or-year rule (D-30).

Check against AC-12: in "Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi", "March" has no applied cue and is followed by "se". So `date` stays missing, and the first prompt asks for both the claim ID and the date.

**Reason.**
- This keeps no-key mode from taking "stuck since" dates as the application date, which would put a fact the user did not say into the RTI (behaviour rule).
- When the rule is unsure, it asks, which costs at most one round out of the three allowed.

---

## D-33. Chrome's Hindi voice may send prompt text to Google (architecture §16, observation 1)

**Decision.**
- **Voice choice.** When choosing a Hindi voice (AC-13), the app prefers a voice with a `hi` language tag and `localService === true`. Only if none exists does it use a `hi` voice with `localService === false`.
- **New main-screen line.** The D-10 line is replaced, word for word, by:

  "Jawab कुछ भी सेव नहीं करता। आपकी आवाज़ Google (Chrome) या Wispr Flow को जाती है, ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है, और AI मोड में टेक्स्ट Anthropic को जाता है। / Jawab saves nothing. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic."

- D-10 itself is left unchanged in this file, as instructed. For the on-screen wording only, D-33 replaces it; the rest of D-10 (nothing stored, no logs of transcripts) still applies.
- The new line still meets AC-7, because it names where voice and text are sent.

**Reason.**
- The read-back speaks the case, number and date, and with a network voice that text may go to Google.
- The user should be told, consistent with the reason for D-10. Preferring a local voice where one exists reduces what is sent.
- "May" is used because whether a voice is local depends on the browser and OS (research.md §4), and the app cannot always know in advance which voice the user has.

---

D-34 to D-40 were added on 28 Nov 2026 for Siddharth's change request after he saw the design: "The design which you just opened is very bad. Nothing is understandable in that design. User details, past submitted RTI, any other relevant information should also be there." and "No colours as well, no instructions on how to do it." He chose Option B and answered "Rework first" on priority. Product choices inside the change were delegated to the product manager.

## D-34. The 28 Nov change: what it overrides and its priority order

**Decision.**
- **What it overrides.** For this change, Siddharth's request overrides:
  - D-4 (no name or address in the RTI text), replaced by D-38;
  - D-10 "nothing is stored" and the D-10/D-33 main-screen line, replaced by D-38, D-39 and D-40. The rest of D-10 still applies: no audio or transcript is stored, there is no database, and server logs hold no audio, transcript or draft text;
  - D-16 colour, decoration, "one screen, one task" and type-size rules, replaced by D-35 and D-36. The rest of D-16 still applies;
  - D-22 "Start again clears everything; nothing persists", amended by D-40;
  - the spec non-goals on storing drafts.
- **Option C is not chosen.** There is no login, no account and no server-side storage.
- **Priority order** ("Rework first"):
  1. **Priority 1 (must ship):** the clarity and colour rework (D-35, D-36, D-37).
  2. **Priority 2:** my details (D-38).
  3. **Priority 3:** My RTIs (D-39). This is dropped first if time runs short.
- **Cut rule.**
  - If priority 3 is dropped, then priority 2 may also be dropped. Priority 1 is never dropped.
  - A dropped priority's acceptance criteria are not checked.
  - None of its screens, buttons or wording appear in the app, README or deck.
  - With priority 2 dropped, D-4 and the original AC-24 apply. With both dropped, the D-33 line stays on the main screen.

**Reason.**
- Siddharth's answer sets the order.
- The 30 Nov 11:59 pm IST deadline, with the core build already done, needs a defined fallback.

---

## D-35. Colour palette and visual style (replaces the D-16 colour, decoration and type-size rules)

> 29 Nov: the 480 px width is relaxed by D-47 on the follow-up and read-back screens at 768 px and wider. "Hold button" means the D-43 tap-to-speak button.

**Decision.**
- **Still in force from D-16:** the stack (plain HTML, one CSS file, vanilla JS, no CDN); phone first (at most 480 px wide, works at 360 px); the hold button as the largest element (a circle of at least 160 px); Devanagari type and line height; the 8 px spacing scale; 48 × 48 px touch targets.
- **Palette.** These values are final for the build. Each is a CSS custom property in the stylesheet.

| Role | Property | Value | Used for |
|---|---|---|---|
| Page background | `--bg` | `#FFF8F0` | page |
| Card | `--surface` | `#FFFFFF`, border `#E5E7EB` | summary card, RTI text boxes, strip, list rows |
| Text | `--text` | `#1F2937` | body and Hindi lines |
| Muted text | `--text-muted` | `#4B5563` | English lines, dates |
| Primary (saffron) | `--primary` | `#C2410C`, white text | hold button "ready", copy, download and save buttons |
| Info (navy) | `--info` | `#1E3A8A`, white text | top bar, headings, current tracker step, hold button "listening" |
| Speaking (violet) | `--speaking` | `#6D28D9`, white text | hold button "speaking" |
| Thinking (grey) | `--thinking` | `#4B5563`, white text | hold button "working" |
| Disabled | `--disabled` | `#E5E7EB`, text `#4B5563` | hold button disabled |
| Success (green) | `--success` | `#047857`, white text or on `#FFFFFF` | "Ready to file: Yes", done tracker steps, "Copied" |
| Warning | `--warning` | text `#92400E` on `#FEF3C7` | "Ready to file: No", "Not given" |
| Error | `--error` | text `#B91C1C` on `#FEE2E2` | D-7 error messages |

- **Contrast.** Every text and background pair must reach at least 4.5:1. If the developer finds a pair that does not, he darkens that foreground until it passes and records the new value in design.md.
- **Allowed decoration** (replaces D-16 "No decoration"):
  - a top bar in `--info` with "Jawab" in white;
  - coloured cards and badges from the palette;
  - inline SVG icons for the three "how it works" items and for the tracker's done mark.
  - Not allowed: images, illustrations, gradients, or any animation other than the D-16 pulse while listening.
- **Type sizes.** At most four: heading, prompt, body, and the smaller English line.
- **State is never shown by colour alone.** Each hold-button state keeps its D-17 label. Each tracker step has a mark (D-36).

**Reason.**
- Siddharth said "No colours as well". Saffron, navy and green give each role its own colour and still read as an Indian civic service.
- Fixed values make the palette testable, as the D-17 strings are.
- The colours are a product-manager choice (delegated). Siddharth may overturn them.

---

## D-36. Step tracker, screen headings, next-step lines and the "how it works" strip (replaces D-16 "one screen, one task")

> 29 Nov: D-43 reissues the main, follow-up and read-back next-step lines, the D-7a and D-7i overrides and strip item 1. D-47 replaces "no chat log" and adds the two-part layout on the follow-up and read-back screens. The main screen also shows the D-42 and D-44 choices.

**Decision.**

**Screen layout.** From top to bottom, each flow screen shows:
1. the top bar;
2. the step tracker;
3. the heading;
4. the explanation line;
5. the current prompt or content;
6. the latest transcript;
7. the next-step line;
8. the hold button, where the screen has one.

Earlier turns are still not shown as a chat log.

**Step tracker.**
- It has six numbered segments. Under them is the text "चरण {n} / 6: {name_hi}", with "Step {n} of 6: {name_en}" underneath.
- Each segment has a mark:
  - done: a tick, in `--success`;
  - current: its number on `--info`;
  - upcoming: its number in outline, in `--text-muted`.

| n | name_hi | name_en |
|---|---|---|
| 1 | बोलिए | Speak |
| 2 | सवालों के जवाब | Answer questions |
| 3 | ड्राफ़्ट जाँचिए | Check the draft |
| 4 | स्वीकार या सुधार | Accept or correct |
| 5 | कॉपी और फ़ाइल | Copy and file |
| 6 | रिमाइंडर | Reminder |

**Which step each screen shows:**
- **Step 1:** the main screen, while the story is recorded, and while the story is being processed.
- **Step 2:** every follow-up prompt, including the pension and two-case prompts. The no-draft screens (D-7d, D-7e) also show step 2.
- **Step 3:** the read-back screen, while the read-back is shown or spoken.
- **Step 4:** the read-back screen, from the moment the user presses the hold button to reply until the reply is handled. After a correction, the screen goes back to step 3 for the new read-back.
- **Step 5:** the output screen.
- **Step 6:** the output screen, after the .ics button has been pressed. All six segments are then marked done.
- A D-7 message shown on a screen does not change that screen's step.

**Headings, explanation lines and next-step lines.** Hindi is shown above English. These lines are on screen only and are not spoken.

| Screen | Heading | Explanation | Next-step line |
|---|---|---|---|
| Main (step 1) | अपनी अटकी अर्ज़ी के लिए RTI बनाइए / Make an RTI for your stuck application | the D-27 line | अब: नीचे का बटन दबाकर रखें और बोलें। बात पूरी होने पर छोड़ दें। / Now: press and hold the button below and speak. Release it when you finish. |
| Follow-up (step 2) | कुछ और जानकारी चाहिए / A few more details needed | RTI पूरा करने के लिए Jawab को ये बातें चाहिए। / Jawab needs these facts to complete the RTI. | अब: बटन दबाकर रखें और जवाब बोलें। / Now: press and hold the button and say your answer. |
| Read-back (steps 3–4) | अपना RTI जाँचिए / Check your RTI | Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है। / Jawab made this draft from what you said. | अब: सही हो तो बटन दबाकर 'ठीक है' बोलें। कुछ बदलना हो तो बटन दबाकर बताइए, जैसे 'नंबर बदलो'। / Now: if it is right, hold the button and say 'theek hai'. To change something, hold the button and say it, for example 'number badlo'. |
| Output, step 5 | आपका RTI ड्राफ़्ट / Your RTI draft | नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं। / Below are the RTI text, where it goes and the steps to file it. | अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें। / Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder. |
| Output, step 6 | same as step 5 | same as step 5 | हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं। / Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder. |
| No draft (D-7d, D-7e) | यह RTI अभी नहीं बन सकता / This RTI cannot be made yet | the D-7d or D-7e message | अब: 'फिर से शुरू करें' दबाइए। / Now: press 'Start again'. |

Overrides of the next-step line:
- **D-7a (microphone denied):** "अब: ब्राउज़र में माइक की अनुमति दें, फिर 'फिर कोशिश करें' दबाइए। / Now: allow the microphone in your browser, then press 'Try again'."
- **D-7i (no speech recognition):** "अब: यह पेज Chrome में खोलें। / Now: open this page in Chrome."

**"How it works" strip.**
- It appears on the main screen only, below the D-27 line (amended 28 Nov overnight so the hold button stays visible at 360×740; design.md N-1).
- It has three numbered items, each with an inline SVG icon:
  1. बटन दबाकर रखें और अपनी समस्या बोलें। / Hold the button and tell your problem.
  2. Jawab के सवालों के जवाब दें। / Answer Jawab's questions.
  3. RTI कॉपी करें और RTI Online पर फ़ाइल करें। / Copy the RTI and file it on RTI Online.
- The strip is not spoken.
- It is not repeated on later screens, because the tracker and the next-step line do that job there.

**Reason.**
- "Nothing is understandable" and "no instructions on how to do it" (Siddharth). Every screen now says where the user is, what the screen is for and what to do next.
- Option A, which Option B includes, named a "1 of 6" tracker. Steps 3/4 and 5/6 share a screen, so the user's own action moves the tracker on.
- All Hindi here has the same unreviewed status as D-17.

---

## D-37. Output summary card

> 29 Nov (walkthrough): after "No" to the number question, the number row shows "नहीं है / Don't have one" (D-53).

**Decision.**
- The output screen shows a card headed "सारांश / Summary", above the RTI texts. It has five labelled rows, Hindi above English:
  - "मामला / Case": `label_hi` / `label_en`;
  - "कहाँ जाएगा / Goes to": `public_authority`, `ministry_department`;
  - "{number_label_hi} / {number_label_en}": the number, or "नहीं बताया गया / Not given";
  - "आवेदन की तारीख़ / Date applied": the date as it appears in the Hindi text and in the English text, or "नहीं बताया गया / Not given";
  - "फ़ीस / Fee": "₹10 / Rs 10".
- The card's values are the same values used in the RTI texts.
- The card leaves the existing output items (AC-26 to AC-29) in place and does not replace them.

**Reason.** Option A specified the card's contents: case, authority, number, date and fee.

---

## D-38. My details (replaces D-4). Priority 2

> 29 Nov: the next-step line is reissued in D-43. Answers can be typed (D-46). The English block leaves out a name or address that RTI Online cannot accept, and the screen adds an English-letters line (D-48). The capture screen also shows the language buttons (D-59).

**Decision.**
- **What is collected.** Name, address and mobile number. The user speaks them once, and they are saved only in this browser's `localStorage`.
- **Entry points.**
  - A "मेरी जानकारी / My details" button on the main screen.
  - On the output screen, when no details are saved, an "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" button. After Save, the app returns to the output screen. Both texts are rebuilt, the D-6 checks run again, and (if D-39 ships) that draft's My RTIs entry is updated.
- **The details screen.**
  - It has the top bar, the heading "मेरी जानकारी / My details" and this explanation: "यह जानकारी आपके RTI के अंत में जुड़ेगी। यह सिर्फ़ इसी ब्राउज़र में सेव होगी। ब्राउज़र का डेटा साफ़ करने पर यह मिट जाएगी। / These details are added at the end of your RTI. They are saved only in this browser. Clearing this browser's data deletes them."
  - There is no step tracker. The screen is outside the six-step flow.
  - Its next-step line is: "अब: बटन दबाकर रखें और बोलें, या 'छोड़ें' दबाइए। / Now: hold the button and speak, or press 'Skip'."
- **Capture.**
  - The app asks for the three fields one at a time, in this order. Each prompt is shown and spoken (Hindi), and each answer uses the same hold button:
    1. "अपना पूरा नाम बोलिए। / Say your full name."
    2. "अपना पूरा पता बोलिए, पिन कोड के साथ। / Say your full address, with PIN code."
    3. "अपना 10 अंकों का मोबाइल नंबर बोलिए। / Say your 10-digit mobile number."
  - Each transcript is shown on screen.
  - The "छोड़ें / Skip" button, or a D-7l phrase, skips a field.
  - There is no limit on retries.
- **Cleaning.** The app only removes words. It never adds any.
  - **Name:** a leading "mera naam", "मेरा नाम" or "my name is", and a trailing "hai" or "है", are removed. Trailing `।` and `.` are removed, then the text is trimmed. At least 1 word must remain.
  - **Address:** the same, with "mera pata", "मेरा पता" and "my address is" as the leading phrases. At least 2 words must remain. Otherwise the D-7b message is played and the address is asked again.
  - **Mobile:**
    - Devanagari digits ०–९ become 0–9, and spaces, hyphens and dots are removed.
    - The result must then be exactly one run of digits.
    - A 10-digit run is used as it is. A leading `+91` or `91` on a 12-digit run, or `0` on an 11-digit run, is removed.
    - Anything else plays (spoken) "मोबाइल नंबर में 10 अंक नहीं मिले। एक-एक अंक साफ़ बोलिए। / The mobile number did not have 10 digits. Say each digit clearly." and the number is asked again.
  - D-7b (empty) and D-7f (other script) apply as usual.
- **Review.**
  - The screen lists "नाम / Name", "पता / Address" and "मोबाइल / Mobile", each with its value or "नहीं दिया / Skipped", and a "फिर से बोलें / Speak again" button for each.
  - A "सेव करें / Save" button saves the details and shows "सेव हो गया / Saved". Save needs at least one field.
  - A "वापस / Back" button leaves the details screen without saving (added 28 Nov overnight, design.md N-5; the string belongs to D-38 as well as D-39, so it ships even if priority 3 is cut).
  - The review is not spoken.
- **Never spoken, never sent.**
  - The app never passes a saved name, address or mobile number to speech synthesis.
  - The browser never sends them to the server or to the LLM as text. The applicant block is added to the texts in the browser.
  - The details capture is rule-based in both modes.
  - The only time they leave the device is when the voice itself goes to speech-to-text (Google, or Wispr Flow through the server).
- **In the RTI text.**
  - When details are saved, both texts end with this block, separated from the Section 6(3) line by a blank line.

    Hindi:
    ```
    भवदीय,
    आवेदक:
    नाम: {name}
    पता: {address}
    मोबाइल: {phone}
    ```
    English:
    ```
    Yours faithfully,
    Applicant:
    Name: {name}
    Address: {address}
    Mobile: {phone}
    ```
  - The line for a skipped field is left out.
  - With no saved details, there is no block, and AC-24 applies as originally written.
  - Values are inserted exactly as saved in both texts. They are not transliterated, so a name recognised in Devanagari also appears in Devanagari in the English text.
  - The block counts toward D-6 check 4 (3000 characters).
  - The read-back (D-17) does not speak the block. The read-back screen shows it, as part of the Hindi draft.
- **Change and delete.**
  - The main-screen button opens the review with the saved values. "फिर से बोलें / Speak again" replaces a field.
  - "मेरी जानकारी मिटाएँ / Delete my details" changes to "पक्का मिटाएँ? / Confirm delete". A second press removes the details from storage.
  - When D-39 ships, the screen also says: "पिछले RTI में लिखी जानकारी इससे नहीं मिटेगी; उन्हें 'मेरे RTI' में मिटाएँ। / Details already in past RTIs are not removed; delete those in My RTIs."
- **Storage failure.** If `localStorage` throws or is unavailable, the app shows "इस ब्राउज़र में सेव नहीं हो सका। यह सिर्फ़ अभी के लिए इस्तेमाल होगा। / Could not save in this browser. It will be used for this visit only." It then uses the details until the page is reloaded, and the flow continues.

**Reason.**
- Siddharth asked for user details in the RTI, spoken once and kept on the phone only (Option B).
- Not speaking the details and not sending them as text keeps them off Google's voice service (D-33) and away from Anthropic.
- Not transliterating keeps the "never add what he didn't say" rule.
- RTI Online still asks for these details in its own form fields (research.md §2), so AC-28 step 4 stays.

---

## D-39. My RTIs (replaces D-10 "nothing is stored" for drafts). Priority 3

> 29 Nov: new entries hold the D-48 texts, and the entry screen shows the D-48 lines (D-48, "My RTIs").

**Decision.**
- **What is saved.**
  - An entry is saved to `localStorage` the first time the output screen is shown for an accepted draft.
  - Each entry holds:
    - an id;
    - the created date (Asia/Kolkata);
    - `label_hi`, `label_en`, `public_authority` and `ministry_department`;
    - the Hindi text and the English text, exactly as shown (including any D-38 block).
  - No transcript or audio is saved.
- **Entry point.** A "मेरे RTI ({n}) / My RTIs ({n})" button on the main screen, where n is the number of saved entries.
- **List screen.**
  - It has the top bar, the heading "मेरे RTI / My RTIs" and this line: "ये RTI सिर्फ़ इसी ब्राउज़र में सेव हैं। ब्राउज़र का डेटा साफ़ करने पर ये मिट जाएँगे। / These RTIs are saved only in this browser. Clearing this browser's data deletes them."
  - Entries are listed newest first. Each row shows:
    - "{DD-MM-YYYY} · {label_hi} / {label_en}";
    - `public_authority`;
    - "अपील रिमाइंडर / Appeal reminder: {DD-MM-YYYY}", which is the created date + 30 days (Asia/Kolkata). D-3 counts the .ics date from the download date instead. The two normally fall on the same day, but they differ if the .ics is downloaded on a later day than the draft was made. The list uses the created date because the entry may have no download.
  - With no entries, it shows "अभी कोई RTI सेव नहीं है। / No saved RTIs yet."
  - It has a "वापस / Back" button.
- **Entry screen.**
  - Opened by tapping a row.
  - Shows the row's three lines, the saved Hindi and English texts with the D-17 copy buttons, "यह RTI मिटाएँ / Delete this RTI" and "वापस / Back".
  - There is no editing, and no .ics from the list.
- **Delete.**
  - "यह RTI मिटाएँ / Delete this RTI" and "सब मिटाएँ / Delete all" (on the list screen) each change to "पक्का मिटाएँ? / Confirm delete". A second press deletes.
- **Storage failure.** The output screen shows "इस RTI को 'मेरे RTI' में सेव नहीं किया जा सका। / This RTI could not be saved to My RTIs." and the flow continues.
- **Never sent.** Entries are never sent to the server.
- **No cap.** There is no limit on the number of entries. A full store is handled as a storage failure.

**Reason.**
- Siddharth asked for past submitted RTIs. Option B specified the date, authority and day-30 appeal date.
- The app cannot know whether or when he filed, because filing is manual. So the list shows drafts and dates them as D-3 does.

---

## D-40. Storage, the privacy line, Start again and README (replaces the D-10/D-33 on-screen line; amends D-22)

**Decision.**
- **Where data is stored.** Only D-38 details and D-39 entries are stored, only in that browser's `localStorage`. Nothing is stored on any server. The rest of D-10 still applies.
- **Main-screen privacy line.** It replaces the D-33 line when D-38 or D-39 ships.
  - The template is: "Jawab {X_hi} सिर्फ़ इसी ब्राउज़र में सेव करता है, किसी सर्वर पर नहीं। आपकी आवाज़ Google (Chrome) या Wispr Flow को जाती है, ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है, और AI मोड में टेक्स्ट Anthropic को जाता है। / Jawab saves {X_en} only in this browser, not on any server. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic."
  - {X} is filled according to what ships:
    - D-38 and D-39: "आपकी जानकारी (नाम, पता, फ़ोन) और आपके पिछले RTI" / "your details (name, address, phone) and your past RTIs";
    - D-38 only: "आपकी जानकारी (नाम, पता, फ़ोन)" / "your details (name, address, phone)";
    - D-39 only: "आपके पिछले RTI" / "your past RTIs";
    - neither: the D-33 line stays.
  - When D-38 or D-39 ships, the phrases "saves nothing" and "कुछ भी सेव नहीं करता" appear nowhere in the app, the README or the deck.
- **Start again** (amends D-22). It clears the current session's facts, transcripts and draft. It does not delete saved details or My RTIs entries.
- **README.** When D-38 or D-39 ships, the README:
  - states which of them are in the build;
  - states what is stored, that it is stored only in the browser's `localStorage` and never on a server;
  - explains how to delete it (the delete buttons, or clearing the browser's site data);
  - states that spoken details still pass through speech-to-text.

**Reason.**
- "Stored only on the phone" is not the same as "never leaves the phone". The line has to say "stored", not "not sent".
- The current build, README and privacy line say "Jawab saves nothing", which would become false.

**Forward pointer (29 Nov):** the speaking-language choice is also stored (D-42). The privacy line is unchanged. The README lists it (AC-80).

---

D-41 to D-49 were added on 29 Nov 2026 after Siddharth tested the build at http://localhost:3000 in no-key mode (Chrome speech hi-IN, rule-based drafting) and asked for a rework. His feedback, paraphrased by the main session, was:
1. the transcript is garbled ("comma RTI jawab and basic");
2. use tap to start and tap to stop, not hold;
3. he could not get past step 2 because it kept asking for the number, and he wants an on-screen "I don't have it" option;
4. ask up front whether he has a number;
5. one side for the current question, the other for the case so far, stacked on a phone with the summary collapsible;
6. better UX, including typing instead of speaking.

The RTI Online live check of 29 Nov (research.md, "RTI Online live check") is also used. Product choices were delegated to the product manager. Nothing here depends on an API key.

## D-41. The 29 Nov rework: scope, priorities, cut rule and what it overrides

**Decision.**
- **Labels.** "P1" and "P2" are 29 Nov labels only. They are separate from the 28 Nov "priority 1–3" (D-34), which stay as they are.
  - **P1 (must ship 29–30 Nov):** D-42, D-43, D-44, D-45 (number and date buttons), D-46, D-47, D-48.
  - **P2 (cut first):** D-45 (case buttons and read-back accept button), D-49.
- **Cut rule.**
  - A dropped P2 item's ACs are not checked, and none of its buttons or wording appear.
  - P1 is not dropped.
- **What it overrides.**
  - D-7a and D-7i, which allowed no typed input: replaced by D-46.
  - D-16/D-35, one column of at most 480 px, on the follow-up and read-back screens at 768 px and wider: replaced by D-47.
  - D-17: the button labels and filing steps are replaced by D-43 and D-48.
  - D-20: hold-to-speak and "no other input control" are replaced by D-43, D-45 and D-46.
  - D-36: the next-step lines, strip item 1 and "no chat log" are replaced by D-43 and D-47.
  - D-38: the next-step line and the English block are changed by D-43 and D-48.
  - D-1: English question 3 wording, changed by D-48.
  - D-6: a sixth check is added (D-48).
  - The spec non-goal on typed input.
  - spec §3.3 `lang = "hi-IN"`.

**Reason.**
- Items 1–4 of the feedback stop the flow, and so does the portal's character rule (research.md), so they are P1.
- The language fix cannot be verified without a real microphone, so typing (D-46) is the fallback that can be verified, and it is also P1.

## D-42. Speaking language (hi-IN or en-IN), remembered in this browser. P1

**Decision.**
- The main screen shows "बोलने की भाषा / Speaking language" with two buttons:
  - "हिंदी / Hindi", which sets Chrome recognition `lang` to `"hi-IN"`;
  - "English / English or Hinglish", which sets it to `"en-IN"`.
- The selected button shows a tick and `aria-pressed="true"`, so the selection is not shown by colour alone.
- **First visit.** Nothing is selected, and the speak button stays disabled until a language is chosen.
- **Remembered.** The choice is saved in `localStorage` and preselected on every later visit. It can be changed on the main screen at any time (and, from 29 Nov, on the details capture screen, D-59), and it applies to every later recording, including the details screen.
  - If `localStorage` throws, the choice is used for this visit only. No message is shown.
- **What it does not change.**
  - The Wispr Flow path still sends `language` `["hi","en"]` (AC-42).
  - Spoken prompts stay in Hindi (AC-13).
  - The D-7f check is unchanged.

**Reason.**
- The likely cause of the garbled transcript is that recognition is fixed to hi-IN (public/app.js:258) while he spoke English or Hinglish. This is **not reproduced**: it needs a real microphone (spec Open question 36).
- en-IN returns Latin script. The D-5 keywords and the D-2 phrases already have Roman forms. Latin details also suit RTI Online (D-48).
- Mapping Hinglish to en-IN is a product manager choice, **unverified**.

## D-43. Tap to start, tap to stop. P1

**Decision.**
- **Recording.**
  - The first tap starts recording. A second tap stops it.
  - It also stops at 120 s (D-7m).
  - A pause in speech does not stop it, so in Chrome recognition keeps running through a 5-second silence.
- **Tapping while the app speaks** stops the speech and starts recording (D-20b, kept).
- **While "Working…"** the button is disabled, as before.
- **Button labels** (replace the D-17 hold labels; "Working…" is unchanged):

| State | Hindi | English |
|---|---|---|
| ready | दबाइए और बोलिए | Tap and speak |
| recording | बोलिए… रोकने के लिए फिर दबाइए | Listening… tap again to stop |
| app speaking | बोल रहा हूँ… जवाब के लिए दबाइए | Speaking… tap to reply |

- **Reissued lines.** These are final, word for word, and include the D-45 and D-46 options:
  - Main next-step line, while no language is chosen or D-44 is not answered: "अब: पहले ऊपर दिए विकल्प चुनिए। / Now: first choose the options above."
  - Main next-step line, after both are answered: "अब: बटन दबाइए और अपनी बात बोलिए, फिर रोकने के लिए दोबारा दबाइए। या नीचे लिखिए। / Now: tap the button and tell your story, then tap again to stop. Or type it below."
  - Follow-up next-step line: "अब: बटन दबाकर जवाब बोलिए या लिखिए। जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए। / Now: tap the button and say your answer, or type it. For anything you don't have, tap its 'don't have' button."
  - Read-back next-step line (29 Nov walkthrough: English mode and the "No" example are changed by D-54): "अब: सही हो तो बटन दबाकर 'ठीक है' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'नंबर बदलो'। / Now: if it is right, tap the button and say 'theek hai', or type it. To change something, say or type it, for example 'number badlo'."
  - D-7a override: "अब: ब्राउज़र में माइक की अनुमति दें और 'फिर कोशिश करें' दबाइए, या नीचे लिखिए। / Now: allow the microphone in your browser and press 'Try again', or type below."
  - D-7i override: "अब: यह पेज Chrome में खोलें, या नीचे लिखिए। / Now: open this page in Chrome, or type below."
  - Strip item 1: "बटन दबाइए और अपनी समस्या बोलिए, या लिखिए। / Tap the button and tell your problem, or type it."
  - D-38 next-step line: "अब: बटन दबाकर बोलिए या लिखिए, या 'छोड़ें' दबाइए। / Now: tap the button and speak or type, or press 'Skip'."
- In earlier ACs, "hold button" means this button, "press and hold" means the first tap, and "release" means the second tap.

**Reason.** Siddharth asked for tap to start and tap to stop. Holding a button for a long story is hard on a phone.

## D-44. Up-front question: do you have a number? P1

**Decision.**
- The main screen shows, below the language choice: "क्या आपके पास आवेदन या रेफ़रेंस नंबर है? / Do you have an application or reference number?" There are two buttons, "हाँ, है / Yes" and "नहीं है / No".
- The question is asked again on every run. Nothing is preselected, it is not saved, and "Start again" and a reload clear it.
- The speak button and the type box (D-46) stay disabled until it is answered.
- **Yes:** the flow is as before. The number is asked if it is missing, and the D-45 button is offered.
- **No:**
  - The number is marked not given from the start, as in D-7l.
  - No follow-up asks for it. The rule-based prompts use the D-17 rows without a number: "case", "date" and "case + date".
  - The app takes no number from the story or from any answer. A number can still be added at read-back with the D-2 "number" correction.
  - The summary card and "Not given" list show the number as "Not given", as for any missing fact. (Replaced 29 Nov by D-53: the number is not listed as "Not given" after "No".)
- The same applies in LLM mode, where the number is sent as not given.

**Reason.**
- research.md (RTI Online live check): an RTI needs no application or claim number.
- Ignoring digits after "No" stops amounts or counts being taken as a number, so no fact is invented.

## D-45. On-screen "don't have" buttons, case buttons and an accept button

**Decision.**
- **P1: number and date buttons.**
  - Every follow-up prompt that asks for the number shows "मेरे पास {N_hi} नहीं है / I don't have the {N_en}". Every prompt that asks for the date shows "मुझे तारीख़ याद नहीं / I don't remember the date". `{N}` is as in D-17.
  - This includes the D-25 pension and two-case rounds, and the prompt shown again after a D-7b, D-7f or D-7k message.
  - **A tap acts as D-7l for that fact only.**
    - The fact is marked not given and is never asked again.
    - The button disappears.
    - Nothing is spoken.
  - When every fact asked in the round has been resolved by buttons, the round ends and the app moves on: to the next round for a fact still missing, such as the case, or to read-back. No speech is needed.
  - The round counts as one of the three, the same as a spoken "pata nahi".
- **P2: case buttons.**
  - A prompt that asks the case shows one button per option. These are the eight `label_hi / label_en` values for the "which department" prompt, the three options of the AC-17 pension prompt, or the two named cases of the D-7g prompt.
  - A tap sets the case exactly as saying that label would.
  - There is no "don't have" button for the case (D-25). Without P2, the case is given by voice or by typing (D-46).
- **P2: accept button.**
  - Read-back shows "ठीक है, आगे बढ़ें / Looks right, continue".
  - A tap acts as a D-2 accept phrase, so D-6 check 2 passes.

**Reason.**
- Siddharth could not get past step 2, and "don't know" worked only by voice.
- A voice-only path can loop: D-7b, D-7f and D-7k do not use up a round.

## D-46. Type instead of speak. P1

**Decision.**
- Every screen with the speak button shows a text box labelled "या यहाँ लिखिए / Or type here" and a "भेजें / Send" button. (29 Nov walkthrough: the prompt comes above the box, D-55.) These screens are the main screen, follow-up, read-back and details capture.
- **Typed text is handled exactly like a transcript of that step.**
  - It is shown as the transcript.
  - The D-7b and D-7f checks apply.
  - It goes through the same extraction, the same D-2 matching and the same D-38 cleaning.
  - It goes only where a transcript of that step would go.
- Typed details answers are never sent from the browser (AC-69).
- The box and Send are disabled while recording or "Working…".
- **Without a microphone.**
  - Typing works without microphone permission and without speech recognition.
  - D-7a and D-7i still show their messages, with the D-43 overrides, but the flow can be completed by typing.
- A text editor for the draft itself is still out of scope (D-7h).

**Reason.**
- It is the fix that can be verified today if the language fix (D-42) does not cure garbled transcripts.
- It also lets details be typed in English letters (D-48).

## D-47. Two-part layout: current question and "Your case so far". P1

**Decision.**
- It applies to the follow-up and read-back screens only. The output screen has the D-37 card instead, and the main and details screens are unchanged.
- **At 768 px and wider:**
  - The content width is at most 960 px.
  - The top bar and tracker span the full width.
  - Below them are two columns: on the left, the current question (heading, explanation, prompt, latest transcript, D-45 buttons, next-step line, speak button, type box); on the right, the panel.
- **Below 768 px:**
  - One column, with the current question first and the panel below it.
  - The panel is collapsible, with its heading as the toggle. It is collapsed when the screen first opens and keeps the user's open or closed state for the rest of the run.
- **The panel.**
  - Heading: "आपका मामला अब तक / Your case so far".
  - Rows, Hindi label above English, in this order:
    1. "नंबर है? / Have a number?": हाँ / Yes, or नहीं / No (D-44);
    2. "आपकी बात / Your story": the story transcript;
    3. "मामला / Case": `label_hi / label_en`, or "अभी बाकी / Still needed";
    4. "{number_label_hi} / {number_label_en}" (generic D-17 label before a case is matched): the value, "नहीं बताया गया / Not given", or "अभी बाकी / Still needed" (after "No", "नहीं है / Don't have one", D-53);
    5. "आवेदन की तारीख़ / Date applied": the same three states;
    6. "आपके जवाब / Your answers": each follow-up answer in order and numbered. An answer is the transcript, the typed text or the label of the D-45 button tapped.
  - Rows 3–5 update after each answer or correction is handled.
  - The panel is not spoken and not stored. "Start again" empties it.
- D-36 "earlier turns are not shown as a chat log" no longer applies to these two screens.
- AC-58 (no sideways scrolling at 360 px) still applies.

**Reason.** This is Siddharth's layout request (feedback 5). On a phone, collapsing the panel keeps the prompt and the button in view.

## D-48. RTI Online-safe English text; the Hindi text for post or print only. P1

**Decision.**
- **Allowed set.** A–Z, a–z, 0–9 and `, . - _ ( ) / @ : & ? \ %`, plus space and line break (research.md, RTI Online live check). Spaces and line breaks are **assumed** to be allowed: they are not named in the quoted rule.
- **The English text is the one for RTI Online.**
  - The output screen shows it first, under "RTI Online पर यही अंग्रेज़ी टेक्स्ट पेस्ट करें। / Paste this English text on RTI Online."
  - The Hindi text follows, under "हिंदी टेक्स्ट सिर्फ़ डाक से भेजने या प्रिंट करने के लिए है। RTI Online हिंदी अक्षर नहीं लेता। / The Hindi text is for sending by post or printing only. RTI Online does not accept Hindi letters."
  - The copy labels are unchanged (D-17).
- **Template.** English question 3 becomes "The time limit prescribed for this service under your Citizens Charter or the applicable rules, with a copy of the relevant page." This removes the apostrophe in "citizen's" (current strings.js:330). The Hindi text is unchanged.
- **Building the English text.**
  - **Digits.** Devanagari digits ०–९ in any value become 0–9 in the English text only.
  - **Name and address (D-38).**
    - A saved name or address with any character outside the set is left out of the English block only. The Hindi block keeps it.
    - The output then shows, for each field left out: "आपके {नाम/पता} में ऐसे अक्षर हैं जो RTI Online नहीं लेता, इसलिए यह अंग्रेज़ी टेक्स्ट में नहीं जोड़ा गया। RTI Online के फ़ॉर्म में इसे अलग से भरें, या 'मेरी जानकारी' में इसे अंग्रेज़ी अक्षरों में लिखें। / Your {name/address} has characters RTI Online does not accept, so it was left out of the English text. Fill it in the RTI Online form, or type it in English letters in My details."
    - If no applicant line is left in the English block, the whole English block is left out.
    - The app never transliterates (D-38).
  - **Date.** The English date is already built from parsed parts: the day and year as digits and the month from `MONTHS_EN` (public/engine/template.js). So it uses only allowed characters, and no new rule is needed.
  - **Other values.** The app does not change any other value. A number with a character outside the set fails check 6.
- **D-6 check 6.**
  - The check is "the English text contains only characters in the allowed set". Its display name is "RTI Online के अक्षर / RTI Online characters".
  - When it fails, "Ready to file: No" names it and lists each character found outside the set. Below it the output shows: "RTI Online पर पेस्ट करने के बाद ये अक्षर वहीं बदलें: {chars} / After pasting on RTI Online, change these characters there: {chars}".
  - Checks 3 and 4 still apply to both texts. Check 6 applies to the English text only.
- **My RTIs (D-39).**
  - New entries save the D-48 texts.
  - Entries saved before this change keep their saved texts, which may contain "citizen's". There is no editing (D-39).
  - The entry screen shows the two D-48 lines above the saved English and Hindi texts.
- **The 3000-character cap** (D-6 check 4) is now confirmed by the guidelines page (research.md, RTI Online live check).
- **Details screen line.** The details screen adds this line under the D-38 explanation: "RTI Online के लिए नाम और पता अंग्रेज़ी अक्षरों में दें: 'English' चुनकर बोलिए या अंग्रेज़ी में लिखिए। / For RTI Online, give your name and address in English letters: choose English and speak, or type in English."
- **Filing steps (replace AC-28 / D-17).** English is exact, with Hindi above each line:
  1. rtionline.gov.in खोलें और "Submit Request" चुनें। / Open rtionline.gov.in and choose "Submit Request".
  2. दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें। / Read the guidelines, tick the box to accept them, and continue.
  3. अपना ईमेल आईडी (ज़रूरी), मोबाइल नंबर और स्क्रीन पर दिखा सुरक्षा कोड भरें, फिर ईमेल पर आया OTP डालें। / Enter your email ID (required), mobile number and the security code shown, then enter the OTP sent to your email.
  4. मंत्रालय/विभाग "{ministry_department}" चुनें, फिर लोक प्राधिकरण "{public_authority}" चुनें। / Choose the Ministry/Department "{ministry_department}", then the Public Authority "{public_authority}".
  5. अपना नाम, पता, पिन कोड, नागरिकता और BPL हाँ/नहीं भरें। / Enter your name, address, PIN code, citizenship and whether you are BPL.
  6. कॉपी किया हुआ अंग्रेज़ी RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। हिंदी टेक्स्ट वहाँ पेस्ट न करें। / Paste the copied English RTI text into the request text box. Do not paste the Hindi text there.
  7. ₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें। / Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.
  8. सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है। / Submit, and note the registration number shown. Confirmation also comes by email and SMS.

**Reason.**
- The portal rejects Devanagari and symbols (research.md, live), so the Hindi text cannot be filed there and the English text must be clean.
- Leaving a field out is better than transliterating it, because the app adds nothing the user did not say. The portal collects the name and address in its own fields anyway.
- Steps 1–3 were seen live. The step 5 fields come from a third-party source, **unverified** live (research.md).

## D-49. "Keep ready" line above the filing steps. P2

**Decision.**
- There is no separate checklist, because a second list could disagree with the D-48 steps.
- One line is shown directly above the filing steps: "शुरू करने से पहले तैयार रखें: ईमेल आईडी (OTP के लिए), मोबाइल नंबर, पिन कोड, और BPL हों तो BPL कार्ड की PDF। / Before you start, keep ready: your email ID (for the OTP), mobile number, PIN code, and a PDF of your BPL card if you are BPL."

**Reason.**
- The email OTP is mandatory (research.md, live), and a user without an email at hand would stop there.
- The BPL PDF is from a third-party source, **unverified** live.


**Clarification (29 Nov, review question on dialogue.js:281):** when a round asks case, number and date and both "don't have" buttons are tapped, the same round stays open, still asking only for the case. No new round starts (option (a), as built).
---

## D-50. English prompts when English is chosen (29 Nov, Siddharth's answer to Open question 38). P1

- With English chosen (D-42), the app speaks and shows prompts, follow-ups, messages and next-step lines in English, using the English half of each existing pair; the Hindi line becomes the smaller second line. The read-back speaks the English draft.
- Voice: the first en-IN voice, else any voice whose lang starts with "en".
- Next-step lines are never spoken in either language (AC-53 holds; design A-2 overruled 29 Nov).
- English follow-up lead-in, spoken and shown: "Question {n}:" (mirrors the Hindi "सवाल {n}:"; resolves design O-2).
- Overrides the part of D-42 that kept Hindi voice prompts for English. Open question 37 also answered: "No" means no number only (Assumption 22).



---

## D-51 to D-59. Fixes from the 29 Nov user walkthrough (docs/walkthrough-29nov.md). All P1. Decided by the main session for the PM; Siddharth said "fix them".

**D-51 (W1, speaking never ends).** Long spoken text is split into sentence-sized utterances (at । . ? !), each spoken in turn. A watchdog runs for each utterance and ends the "Speaking" state if that utterance's `onend` has not fired within (its characters × 90 ms + 3 s, max 25 s) of it starting: it calls `speechSynthesis.cancel()` and goes to Ready. Tapping the button while speaking still cancels speech and starts listening.

**D-52 (W2, no way out at step 3).** The read-back screen shows the existing "फिर से शुरू करें / Start again" button (secondary style, below "Looks right, continue" if D-45 P2 ships). It behaves like Start again elsewhere (D-22, D-40), so the D-44 number question must be answered again.

**D-53 (W3, contradicting "No").** When the user answered "No" to the number question, and no number has been added by a read-back correction, the number is never listed as "Not given" anywhere: not in the ready-check notes, the summary card or the case panel, and it is not shown in the warning style. The summary card and panel show the number row as "नहीं है / Don't have one" in normal text. "Ready to file" ignores the number. This overrides, for the "No" path only, D-6 ("Not given" list), D-37 and D-47 row 4, and D-44 ("Not given" for the number).

**D-54 (W4, English mode half Hindi).** With English chosen, every bilingual pair on every screen is shown English first and in the larger style, with Hindi second and smaller. This covers headings, the tracker, buttons, panel labels and values, the hold-bar label, messages and next-step lines. With Hindi chosen, nothing changes. The read-back lines in English mode become:
- "If everything is right, say 'yes'. If something needs changing, tell me. / अगर सब सही है, तो 'हाँ' बोलिए। कुछ बदलना है, तो बताइए।"
- the next-step line: "Now: if it is right, tap the button and say 'yes', or type it. To change something, say or type it, for example 'change the date'. / अब: सही हो तो बटन दबाकर 'हाँ' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'तारीख़ बदलो'।"

In Hindi mode, when the number answer was "No", the example 'नंबर बदलो' / 'number badlo' becomes 'तारीख़ बदलो' / 'tareekh badlo'. "yes" and "हाँ" are already accept phrases (D-2), and "date" and "tareekh" are D-2 date keywords. This new wording overrides, for English mode, D-28's accept sentence, the D-43 read-back next-step line, AC-53's "Hindi above English" and AC-96's "no new wording".

**D-55 (W5, question below the type box).** On every voice step (the D-46 screens: main, follow-up, read-back, details capture) the question or prompt comes first, then the "Or type here" box, then Send. At 360×740, focusing the type box scrolls so that the question is visible above it and not covered by the bottom bar.

**D-56 (W6, date without a year). Decided by Siddharth 29 Nov: ask, do not assume.** If a month is given without a year, the app does not fill in a year. In the same follow-up flow it asks once: "आपने किस साल में आवेदन किया था? / Which year did you apply in?", with a "मुझे साल याद नहीं / I don't remember the year" button (same style as D-45). A spoken or typed 4-digit year from 2000 to the current year completes the date. If the user doesn't remember, the RTI keeps the month only (as today) and the year is listed under "Not given" (this does not block "Ready to file"). A day without a month still counts as no date. This keeps spec §3.2, D-1, D-30 and AC-25.

**D-57 (W7, PF shown as pension).** The display label for the EPFO case becomes "पीएफ / पेंशन (EPFO) / PF or pension (EPFO)" everywhere it is shown (replaces the D-18 `pf` label_hi/label_en). Template text and authority are unchanged. My RTIs entries saved before this change keep their saved label, as D-48 does for texts.

**D-58 (W8, dead end for state matters).** Under the existing state-matter message (D-7e), add, shown and not spoken: "राज्य के मामलों के लिए अपने राज्य के RTI पोर्टल पर (अगर है) आवेदन करें, या उस विभाग के जन सूचना अधिकारी को डाक से RTI आवेदन भेजें, राज्य की तय फ़ीस के साथ। / For state matters, apply on your state's RTI portal if it has one, or post an RTI application to the Public Information Officer of that department with the fee set by your state." **Unverified:** research.md does not cover state portals or state fees. The Hindi is unreviewed, as D-17.

**D-59 (W9, instruction with no switch).** The My details capture screen shows the same हिंदी / English language buttons as the main screen, sharing the saved choice (`jawab.lang`), so "choose English" can be followed there. This extends D-42 ("changed on the main screen") and D-38.

W10 (My RTIs count updating late) is fixed only if it is a one-line change. Otherwise it is left.

---

## D-60 to D-65. Change of 30 Nov 2026: information RTIs (Change A) and server speech to text (Change B)

Siddharth said: "RTIs are not just for checking on the lost applications and PFs and everything. They're also to get general information from the government." When the PM proposed spending-only, he answered: "Apart from spending, that was just an example I gave. There are other ways where an RTI comes into the picture. Why are we not adding that?" He also asked for voice to work on every device and browser, because Chrome's speech recognition returns no words on his laptop. Product details were delegated to the PM. Siddharth may overturn any of them. All new Hindi is the PM's draft, unreviewed, the same status as D-17 (spec.md Open question 7). Each spoken line below is spoken in the chosen language per D-50, and every pair follows D-54 ordering.

## D-60. Change A: the information path, its choice and its flow

**Decision.**
- **Choice.** On the main screen, after the D-42 language choice and before the D-44 question, two buttons (D-45 style):
  - "मेरा आवेदन अटका है / My application is stuck"
  - "मुझे सरकारी दफ़्तर से जानकारी चाहिए / I want information from a government office"
  - "My application is stuck" is selected (`aria-pressed="true"`) every time the main screen opens, including after a reload and after Start again. The choice is not stored. With it selected, the main screen and the flow are exactly as before, so AC-1 to AC-105 are unchanged.
  - With "I want information" selected, the D-44 question is hidden, and the path below runs. It never asks for an application number or a date.
- **Step 1 (speak the story).** Prompt, spoken: "आपको कौन-सी जानकारी चाहिए? अपने शब्दों में बताइए। / What information do you want? Tell me in your own words." His answer (voice or the D-46 box) is the **information text**. On this path, the prompt replaces the D-27 opening line, and the main-screen heading becomes "सरकारी जानकारी के लिए RTI बनाइए / Make an RTI to get government information".
- **Step 2 (follow-up).** One item per prompt, in this order, and only if needed:
  1. the department, prompt spoken: "यह जानकारी केंद्र सरकार के किस विभाग या दफ़्तर से चाहिए? / Which central government department or office should give this information?" His answer is the **department**. It is always asked, even if the information text names one, because no-key mode cannot reliably pull a department out of free speech, and both modes must behave the same.
  2. the D-62 English-letters prompt for the department, if needed;
  3. the D-62 English-letters prompt for the information text, if needed.
  - At most three prompts in total. D-7b, D-7f, D-7k and the D-62 too-long prompt do not use one up (as D-46).
  - "Don't have" buttons are not offered for these prompts. A D-7l "pata nahi" phrase as the department answer is not taken as a department. It uses up a prompt, and the department is asked again.
  - If no department is given after three prompts, the no-draft screen (D-36 "This RTI cannot be made yet" heading, with Start again) shows, spoken: "विभाग का नाम बताए बिना RTI नहीं बन सकता। / An RTI cannot be made without the name of the department."
- **Each value is taken as he gave it:** trimmed, with every run of spaces and line breaks made one space. When he gives a value again in English letters (D-62), the English text uses the new value and the Hindi text keeps the first value he gave.
- **Steps 3 to 6** reuse the existing screens (D-63).

**Reason.**
- A default of "stuck" keeps every existing AC and the demo path unchanged.
- One item per prompt lets a single typed answer map to a single field.

## D-61. Change A: drafting, and the amendment to D-1

**Decision.** D-1 is amended **for the information path only**. In the stuck path, D-1 stands unchanged.
- **Template, English** (the applicant block of D-38 follows, as in the stuck path):

```
To,
The Central Public Information Officer,
{department}

Subject: Request for information under Section 6(1) of the Right to Information Act, 2005

Sir/Madam,
Please provide the following information:

1. {question 1}
2. {question 2}
...

If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.
```

- **Template, Hindi:**

```
सेवा में,
केंद्रीय जन सूचना अधिकारी,
{department}

विषय: सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना हेतु आवेदन

महोदय/महोदया,
कृपया निम्नलिखित सूचना प्रदान करें:

1. {प्रश्न 1}
...

यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।
```

- **The questions with no LLM key (verbatim mode):** one question, his information text as given (D-60 cleaning), in both texts. D-48 digit conversion applies to the English text.
- **The questions in LLM mode:** `/api/llm` is called once, with the information text only, as soon as step 1 has it. The department prompt is shown meanwhile. The reply, or its D-7j failure, is awaited before the app decides whether the information text needs the D-62 English-letters prompt. The LLM returns JSON with `questions_en` and `questions_hi`: lists of the same length, 1 to 5 items. Each is an RTI-style question made only from what he said. Items carry no numbering, and the app adds "1.", "2." and so on. The prompt tells it to add no name, place, date, number or fact he did not say, and to use only the D-48 allowed set in English. The app rejects the output, and uses verbatim mode instead with no message, if any of these is true:
  - the JSON does not parse, or the two lists differ in length, or a list has 0 or more than 5 items;
  - an English item is over 300 characters or has a character outside the D-48 allowed set, or contains a line break;
  - a Hindi item is over 300 characters, or contains `{`, `}` or a line break;
  - any run of digits in any item (after converting ०–९ to 0–9) is not also a run of digits in the information text (after the same conversion). A number he spoke as words and the LLM wrote as digits is also rejected. This is accepted: the verbatim question is used instead;
  - the call fails or times out (D-7j).
- If verbatim mode is used for a Devanagari information text, the D-62 English-letters prompt is asked for it (it counts towards the three prompts).
- The LLM writes only the question items. It does not write the opening, department, closing or applicant block, and it is not used for the department, follow-ups or corrections on this path.
- **Corrections (D-2).** Only "remove a question" applies. At least one question must remain, and the rest are renumbered (D-1 rule). Any other correction gets, spoken: "विभाग या आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए। / To change the department or the information you asked for, press 'Start again'." The draft is not changed.
- **D-6 on this path.** Check 1 becomes "a department is given", with check 1's existing display name. Checks 2 to 6 are unchanged.

**Reason.**
- His information can be anything, so a fixed question set cannot cover it. Using his words is the only way to draft without the LLM, and it keeps the §3.2 rule that the text holds only what he said.
- The digit check is the one "adds nothing" guard that can be tested objectively. Other added words are caught only by the read-back and his acceptance (spec.md Open question 44).

## D-62. Change A: RTI Online characters, Latin letters and length limits

**Decision.**
- **Length.** The information text may be at most 1000 characters and the department at most 100. A longer answer is not kept. The app asks again, spoken: "यह बहुत लंबा है। कृपया इसे छोटा करके, ज़्यादा से ज़्यादा {max} अक्षरों में बताइए। / This is too long. Please say it more briefly, in at most {max} characters." {max} is 1000 or 100. This does not use up a prompt.
- **English letters.** A value "needs English letters" when it contains any Devanagari letter (U+0900 to U+097F, except the digits ०–९).
  - The department, in both modes, and the information text, in verbatim mode, are asked again with, spoken: "RTI Online सिर्फ़ अंग्रेज़ी अक्षर लेता है। कृपया इसे अंग्रेज़ी अक्षरों में लिखिए, या 'English' चुनकर बोलिए। / RTI Online accepts only English letters. Please type it in English letters, or choose English and speak." The prompt is shown with the field it is for: "विभाग / Department" or "आपको चाहिए जानकारी / Information you want".
  - In LLM mode, a Devanagari information text is accepted when the LLM reply passes the D-61 checks, because the LLM then writes the English questions.
  - If a value still needs English letters after the three prompts, the draft is made with the value as given. D-6 check 6 then fails and lists the characters, as D-48 already does for other values. The app never transliterates.
- **Other characters.** As D-48 "Other values": the app does not change them. A character outside the allowed set fails check 6, with the D-48 "change these characters there" line.
- The 3000-character cap (D-6 check 4) applies to both texts. At the maximum lengths, with no saved details, the English text is under 3000 characters.

## D-63. Change A: authority, state bodies, output and reuse

**Decision.**
- **Authority.** No authority rows are added. The department he named is used in the template, and the output screen shows, directly above the RTI texts: "विभाग (जैसा आपने बताया): {department}। Jawab ने यह नाम RTI Online पर नहीं जाँचा है। / Department (as you said it): {department}. Jawab has not checked this name on RTI Online." Below it: "यह सिर्फ़ केंद्र सरकार के विभागों और दफ़्तरों के लिए है। / This is for central government departments and offices only."
- **Filing step 4** (D-48) on this path becomes: 'वह मंत्रालय/विभाग चुनें जो "{department}" से मेल खाता हो, या जिसके अंतर्गत यह आता हो, फिर उसका लोक प्राधिकरण चुनें। / Choose the Ministry/Department that matches "{department}", or the ministry it falls under, then its Public Authority.' The other steps are unchanged.
- **State bodies.** The D-7e state-keyword check runs on the department only. A match shows the D-7e screen with the D-58 line. It does not run on the information text, because the D-7e list has topic words ("electricity", "police", "rajya") that a request to a central body may contain.
- **Read-back script** (shown and spoken per D-17, D-28, D-50 and D-54):
  - "मैंने यह समझा: आप {department} से जानकारी माँग रहे हैं। / I understood: you are asking {department} for information."
  - "RTI में ये सवाल होंगे। / The RTI will ask these questions."
  - then each question with the "सवाल {n}: / Question {n}:" lead-in;
  - then the existing accept line (D-17, or D-54 in English mode).
  - In Hindi mode, the department is read as the Hindi text has it. In English mode, it is read as the English text has it.
- **Reused unchanged:** language choice (D-42), tap to start and stop (D-43), the type box (D-46), the six-step tracker and screen lines (D-36), the read-back (D-17, D-50, D-54) with the department as the fact and the questions as drafted, the accept phrases and button (D-2, D-45), my details (D-38), ready-to-file (D-6), copy buttons, the fee and BPL lines (D-7n), the D-48 output order, the day-30 .ics (D-3) and the D-52 Start again.
- **Shown differently on this path:**
  - The case label is "सूचना हेतु आवेदन / Information request".
  - The "Your case so far" panel (D-47) shows the case label, the department and the information text, plus the answers list. It has no number or date rows.
  - The summary card (D-37) shows the case label and the department in place of the authority. It has no number or date rows.
  - A My RTIs entry (D-39) saves the case label as its label and the department as its authority. Its day-30 date is as now.
- **Not on this path:** the D-44 number question, the number and date follow-ups, D-56, the D-7d no-match path and D-7g (two cases).

## D-64. Change B: speech to text through a server provider

**Decision.**
- **Settings.** There are two new environment variables: `STT_PROVIDER` and `STT_API_KEY`.
  - The supported value of `STT_PROVIDER` is `sarvam` (spec.md Open question 41, answered 30 Nov by Siddharth: Sarvam AI).
  - The server is "STT configured" only when both are set and the provider is supported. `/api/config` adds `stt: true/false`.
  - Siddharth enters the key himself in .env and on the host (spec.md Assumption 11).
- **Order used for each recording:**
  1. STT configured: the browser records with MediaRecorder through the existing Wispr recorder and `toWav16k` path in public/app.js, then posts 16 kHz mono 16-bit WAV and the chosen `lang` (hi-IN or en-IN) to `/api/transcribe`. The server sends it to the provider and returns the text. Browser speech recognition is not started.
  2. Else, the Wispr key is set: as now.
  3. Else, browser speech recognition where it exists: as now.
  4. Else, D-7i with the D-46 type box, as now.
- **Limits.**
  - The 120-second limit (D-7m) applies.
  - If the chosen provider's per-request audio limit is shorter than 120 seconds, the recording limit on this path becomes the provider's limit. The value is set when the provider is chosen. There is no splitting.
  - Each provider call times out after 30 seconds.
- **Failure.**
  - If a provider call fails, times out or returns no text, `/api/transcribe` returns an error. The app then shows the D-7k speak-again message, and the D-46 type box stays.
  - The next recording uses the provider again. D-23's switch to Chrome after a failure applies to Wispr only.
- **Privacy (D-10).** The server writes no audio or transcript to disk and does not log them. The key is never sent to the browser. When STT is configured, the D-40 privacy line names the provider: "Google (Chrome) या Wispr Flow" becomes "Google (Chrome), Wispr Flow या {provider}", and "Google (Chrome) or Wispr Flow" becomes "Google (Chrome), Wispr Flow or {provider}", where {provider} is the chosen provider's name. The README says the same.
- **No "key not set" message** is shown for the STT key (D-15; spec.md Assumption 3).
- **Tests** use a stub of the provider API, as Wispr is tested (spec.md Assumption 5). The real-device check is spec.md Open question 42.

**Reason.**
- Chrome speech fails on Siddharth's laptop, and Firefox has none. Recording in the browser and transcribing on the server works wherever MediaRecorder and a microphone exist.
- The recording path is already built for Wispr.

## D-65. 30 Nov cut rule

**Decision.**
- Change A and Change B are each dropped whole if not through QA and review in time. A dropped change's ACs are not checked, and none of its UI, wording, settings or README text appear.
- Change A is dropped first. Change B is kept longest, because voice is the hackathon theme and it is broken on Siddharth's own laptop.
- Open question 41 is answered (Sarvam AI), so Change B is no longer blocked.
- Change C (D-66) follows the same cut rule as Change B and is dropped together with it. It may also be dropped on its own before Change B.
- AC-124 applies whatever is dropped.

## D-66. Change C: Sarvam text to speech (30 Nov, Siddharth: "Use Sarvam for text-to-speech as well.")

**Decision.**
- **When it is used.** When STT is configured with `STT_PROVIDER=sarvam` (D-64), `/api/config` also returns `tts: true`. There is no new variable: the same `STT_API_KEY` is used.
- **Endpoint.** `POST /api/speak` takes `{ text, lang }`, where `lang` is hi-IN or en-IN, as chosen (D-42, D-50). The server sends the text to the provider's text-to-speech API and returns the audio. The browser plays it with an `Audio` element.
- **What is spoken.** Every line that is spoken today (prompts, follow-ups, messages and the read-back), split into sentences as D-51 does. Each sentence is one `/api/speak` call, played in order. Next-step lines stay unspoken (AC-53).
- **Fallback.** Any of these makes that sentence and the rest of that utterance use the existing `speechSynthesis` path with the D-51 watchdog:
  - `tts: false`;
  - the call fails, returns an error status, or returns no audio;
  - the call takes over 10 seconds;
  - the audio does not play.
- **Speak button.** It behaves as now: it shows "Speaking" while audio plays. Tapping it during playback stops the audio and starts listening (D-20, D-43). If playback has not ended within the D-51 watchdog time for that sentence, the app stops it and goes to Ready.
- **Text length.** If the provider's per-request text limit is shorter than a sentence, the server splits the sentence at spaces into parts within the limit and returns their audio in order.
- **Privacy (D-10).** The server writes no text or audio to disk and does not log them. The key is never sent to the browser. With `tts: true`, the D-40 privacy line changes as follows:
  - "ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है" becomes "ऐप जो बोलकर सुनाता है उसका टेक्स्ट {provider} को जाता है";
  - "the text the app reads aloud may go to Google's voice service" becomes "the text the app reads aloud goes to {provider}".

  The README says the same.
- **Unverified (spec.md Assumption 32).** Sarvam's TTS API details, voice names, per-request text limit and pricing are not in research.md. The voice for each language and the limit are fixed by the developer from Sarvam's documentation and recorded here when known.
- **Tests** use a stub of the provider's TTS API, as D-64 does.
- **Cut rule.** As D-65.

## D-67. Answers to design.md 11.11 (Q-1 to Q-18), 30 Nov 2026

Decided by the main session under the standing "PM decides edge cases" rule, to keep the build moving. Siddharth can overturn any of these.

These override any conflicting wording in D-60 to D-66.

- **Q-1. Label for the path group.** No group label.
- **Q-2. Number answer when switching paths.** The D-44 answer is kept for the session when he switches back to "My application is stuck".
- **Q-3. When setup is complete on the information path.** Setup is complete once a language is chosen. The setup next-step line is:
  - "अब माइक दबाइए और बताइए कि किस दफ़्तर से कौन-सी जानकारी चाहिए।"
  - "Now tap the mic and say which office you want information from, and what information you want."
- **Q-4. The step-1 prompt on the information path.**
  - It sits in the same on-screen slot as the stuck-path step-1 prompt.
  - It is spoken once, when the information path is chosen and a voice is available.
- **Q-5. The "how it works" strip.** It does not change.
- **Q-6. The "पता नहीं" line.** It is not shown under the department prompt or the information prompt, because "don't know" is not accepted for either.
- **Q-7. Language buttons on the follow-up screen.** None are added. The D-62 retype prompt says "type it in English letters" and does not say "choose English".
- **Q-8. "Your case so far" panel on this path.**
  - Rows: "विभाग / Office" and "माँगी गई जानकारी / Information wanted".
  - The "Have a number?" row is not shown.
- **Q-9. Removing the last question and the Start-again message.**
  - Removing the last remaining question shows the existing AC-21 refusal.
  - The Start-again message uses the existing --error card.
  - D-7h never shows on this path.
- **Q-10. Reaching Start again from read-back.** He uses the "Start again" button that is already visible on read-back (W2 fix).
- **Q-11. Department row on the summary card.** The label is "विभाग (जैसा आपने बताया) / Department (as you said it)".
- **Q-12. Where-it-goes block and the .ics line.**
  - The output screen's "where it goes" block shows "Department (as you said it): X" and the RTI Online pointer from D-63.
  - The .ics line is "RTI: {department as said}".
- **Q-13. Recording limit.** The 120 s limit stays. The server splits the audio into pieces of at most 29 s for Sarvam's 30 s limit (architecture.md).
- **Q-14. M-I line 1 and AC-122.** AC-122 wins. No "key not set" text is shown for the STT key. M-I line 1 is shown only for what it showed before this change.
- **Q-15. Speak button while /api/speak is fetching.** It shows the existing "Speaking…" state from the moment the fetch starts.
- **Q-16. D-7c "no Hindi voice" notice.** It is not shown when Sarvam text to speech is on (`tts: true`).
- **Q-17. Provider name.** {provider} is written "Sarvam AI".
- **Q-18. Next-step lines on this path.** This path gets its own wording for two lines.
  - Step-2 line:
    - "माइक दबाकर या लिखकर ऊपर दिए सवाल का जवाब दीजिए।"
    - "Answer the question above by tapping the mic or typing."
  - Read-back line:
    - It keeps the existing accept wording of the chosen language.
    - The correction example becomes "सवाल 2 हटाओ" / "remove question 2".
    - It adds: "दफ़्तर या जानकारी बदलनी हो तो 'फिर से शुरू करें' दबाइए।" / "To change the office or the information, press Start again."

## D-68. Answers to architecture.md §19.11 (Q-S1 to Q-S6), 30 Nov 2026

Decided by the main session, as D-67 was. These override any conflicting wording in D-64 and architecture.md §19.

- **Q-S1.** The server cuts the recording into n equal pieces, where n = ceil(duration / 29 s), so each piece is under 29 s.
  - The pieces are transcribed in parallel and joined in order with a space. An empty piece is skipped.
  - If any piece returns an HTTP error, the whole request fails.
  - If every piece is empty, the result is the empty transcript, which shows the D-7b message.
- **Q-S2.** Checked live with Siddharth's key; see docs/research.md, "Live check".
  - `audios[0]` is a plain base64 string.
  - Speaker `priya` works for hi-IN on bulbul:v3.
  - Use `priya` for both languages. The developer makes one live en-IN call to confirm it. If it fails, use `ritu` and record which one worked.
- **Q-S3.** No new variable. Tests pass the stub base URL through the config object.
- **Q-S4.** The value retyped in English letters goes into My RTIs and the .ics.
- **Q-S5.** vercel.json sets `maxDuration: 60` for /api/transcribe and /api/speak. The pieces run in parallel, so 60 s is enough. Fluid compute is not required.
- **Q-S6.** In .env.example, `STT_PROVIDER` is `sarvam` and `STT_API_KEY` is left empty, with no placeholder text. The server treats an empty key as not set.

## D-69. Rulings on the 30 Nov build report (main session, 30 Nov 2026)

- **AC-120 vs D-68 Q-S1.** D-68 wins. If every piece comes back empty, /api/transcribe returns 200 with empty text and the app shows D-7b. AC-120's "error status for empty text" does not apply to this case. QA checks against D-68.
- **Developer choices accepted:**
  - the English-letters prompt without "or choose English and speak" (D-67 Q-7 overrides D-62);
  - on the information path, the "where it goes" block shows the department note in place of the ministry and authority rows;
  - when the department was retyped in English letters, the summary department row has two lines;
  - a one-word information text gets D-7b;
  - the browser waits 35 s for Sarvam STT.
- **State check on the information path (open; fix after Siddharth is back).** The D-63 check wrongly blocks central bodies such as "Central Electricity Authority", "Rajya Sabha Secretariat" and "Central Reserve Police Force".
  - Ruling: on the information path the state check does not block when the department contains any of these markers (case-insensitive): central, union, ministry, government of india, rajya sabha, lok sabha, kendriya, केंद्र, केंद्रीय, भारत सरकार, मंत्रालय.
  - Write a failing test first.

## D-70. Less scrolling (30 Nov evening, spec §3.10, AC-131 to AC-145)

Siddharth: "No one wants to scroll this much." "The scrolling on the first page is okay, but scrolling on the second page, when the person is choosing the department, is a lot." "Ask the product manager to go through the screens once, not just the first and the second screen, but all the screens." The evidence is docs/screens/README.md and its screenshots. Decided by the product manager under the standing rule. Siddharth may overturn it.

**Scope.** Layout and display only. No existing string, dialogue step, engine rule, server route or RTI text changes. The four new labels below are the only new text. They are added to `public/engine/strings.js`, which is the only change under `engine/`.

**Decision: the four items.**
- **A. Department choice (must ship).**
  - The case buttons (`#case-buttons`) are a two-column grid at every width, with 8 px gaps. Each button has the `compact` height of at least 64 px.
  - This applies to the eight-case, three-pension and two-case (D-7g) prompts.
  - On follow-up prompts, the case buttons and the "don't have" buttons move up, directly after the prompt. The order becomes: prompt, case buttons, "don't have" buttons, transcript, next-step line, type box.
  - Then, as the department prompt opens, the question, the first two departments and the tops of the next two are in view above the bar.
  - Estimate at 375 px, with `line-height` 1.6 and about 131 px per label: the group is about 540 px, and up to 600 px with the longest labels wrapping.
- **B. Mic bar (must ship).**
  - The speak button is an 80 px circle at every width (was 160). This includes the setup state, where it sits in the page (A-3), and details capture.
  - The label sits to the right of the circle in one row. The bar is at most 128 px high at 375×812 (was 239, 29% of the screen).
  - The content padding kept for the bar (`#s1 .content`, `#s4.capture .content`, 286 px today) shrinks to match. Nothing may be hidden behind the bar.
  - The pulse ring scales with the circle. Colours, states and labels are unchanged.
- **C. Notices (must ship).**
  - On the follow-up, read-back and no-draft screens, the legal and privacy block is a `<details>` element, closed when it first appears after a load or after Start again.
  - On the main screen, in all step 1 states, the block stays visible as today, with no summary. On the output screen, the legal line stays visible as today.
- **D. Read-back buttons (dropped second).** "Looks right, continue" and "Start again" move directly under the read-back sentences: above the transcript, the next-step line, the type box, the questions line and the draft.
- **E. Output folds (dropped first).** These blocks are each folded into a `<details>` element, closed every time the output screen is shown:
  1. The English text card. The D-48 English line and the English copy button stay visible above it.
  2. The Hindi text card with its copy button. The D-48 Hindi line stays visible above it.
  3. The keep-ready line directly above the 8 filing steps. The "where it goes" block, fee and BPL stay visible above it.

  Everything else keeps its order and stays visible: status, summary card, Add my details, left-out and information notes, reminder and .ics, legal line, Start again.

**New labels, word for word.** Each is a pair, ordered per D-54. None is spoken.
1. Notices: "कानूनी सूचना और निजता" / "Legal notice and privacy"
2. English text: "अंग्रेज़ी टेक्स्ट देखें" / "See the English text"
3. Hindi text: "हिंदी टेक्स्ट देखें" / "See the Hindi text"
4. Filing steps: "RTI Online पर फ़ाइल करने के 8 कदम" / "8 steps to file on RTI Online"

**Screen by screen.** Mobile scroll height at 375×812, today and the target. Targets are estimates from the README block heights (Assumption 33).

| Screen | Change | Today | Target |
|---|---|---|---|
| Main (01, 02, 10) | B only; acceptable per Siddharth | 2945 / 2806 / 2461 | no higher |
| Step 2, department choice (03) | A, B, C | 3003 | 2450; the question, departments 1 and 2, and the tops of 3 and 4 are in view as it opens; the group is at most 600 (was 707) |
| Step 2, information department (11) | B, C | 1943 | 1550 |
| Read-back, stuck path (04) | B, C, D | 3655 | 3250; both buttons are in view as it opens |
| Read-back, information path (12) | B, C, D | 3201 | 2750 |
| Output, stuck path (05, 08) | E | 6496 (8 screens) | 3400 |
| Output, information path (13) | E | 5638 | 3300 |
| My details, capture (06) | B | 1680 | 1650; the prompt, type box and Skip already fit above the bar |
| My details, review (07) | none | 1455 | unchanged |
| My RTIs (09) | none | 812 | unchanged |
| State matter (14) | C | 1472 | 1200; its fixed Start again bar is unchanged |
| My RTIs entry screen | none | not measured | unchanged (out of scope) |

**Kept as they are, on purpose.**
- **The read-back draft stays visible.**
  - The questions are shown only inside the draft (D-28), and AC-33 relies on that.
  - AC-18 says the read-back shows the draft.
  - On the information path he must read the LLM-worded questions to catch any additions (Open question 44).
  - So only the buttons move. The read-back stays about 4 phone screens tall, but nothing on it needs a scroll to act.
- **The details review transcript card is not a bug.**
  - design.md §6A ("Last transcript", amended 29 Nov, review B2) keeps it on purpose, so that the last field's transcript is shown (AC-62).
  - `app.js` `renderDetailsReview` does it deliberately.
  - It is 63 px. It is not changed.
- **Not changed:**
  - the type box and Send;
  - the headings, explanation and next-step lines (AC-53);
  - the tracker (AC-51);
  - the "Your case so far" panel;
  - the "how it works" strip;
  - the summary card;
  - the My RTIs entry screen.

**Amends.**
- **design.md 3.2 and N-10.** The 160 px circle, the "about 240 px" bar and "nothing is shrunk" are replaced by the 80 px circle and the bar of at most 128 px (B).
- **design.md 4.1.**
  - "Main action" table, step 2 row: "case buttons … scroll" becomes the two-column grid (A).
  - design.md 4.6 and D-47 left-column order: the case buttons and "don't have" buttons now come before the latest transcript (A).
  - Step 3 and 4 row: "the accept button is below the draft" becomes "under the read-back sentences" (D).
- **design.md 4.2 items 2 and 3.** "Notices, last in the scrolling content" now applies only to the main screen. On the step and no-draft screens the notices are folded (C).
- **design.md §6.1.** The output layout gets the three folds (E).
- **D-45 and D-47.** On read-back, the accept button and Start again follow the prompt directly (D).
- **AC-23, AC-28, AC-67, AC-95 and AC-108.** These are read as in AC-145 when E ships.

**Cut rule.**
- A, B and C are not dropped.
- If time runs short, E is dropped first, then D.
- A dropped item keeps today's layout. Its ACs are not checked, and none of its labels appear.
- **Missed pixel cap.** If an item is built as specified here and misses one of its pixel caps (estimates), QA records the measured value. The main session then rules on it, as in D-69. No extra layout change is made just to reach a number.

**Reason.**
- Step 2 is Siddharth's named complaint. The department buttons take 707 px, and the notices add 480 px to every step page.
- The fixed mic bar takes 29% of every phone screen.
- On the read-back, the only actions are 3 to 4 screens down.
- The output is the tallest screen. Its 8 screens are mostly the two full texts and the filing steps, which are needed one at a time.
- Each change is CSS, a move of existing elements, or a native `<details>`, so it can be built, QA'd and reviewed in the time left.

## D-71. Claude suggests the office on the information path (30 Nov night)

Siddharth: "Build this now". Product details were decided by the main session under the standing "PM decides" rule, because of the deadline.

**When it runs.** On the information path, in LLM mode, once the information text is known and before the department prompt, the app asks the LLM to suggest the central public authority that holds this information.

**The new LLM output** (a new task, or a new field on an existing one):
- `department_suggestion`: a string or null.
- It is the name of a central ministry, department or public authority, in English.
- It has at most 100 characters.
- It uses only the RTI Online character set from D-48.

The server validates it the same way as the other fields. Any invalid value becomes null.

**What the citizen sees when there is a suggestion.** The department prompt is replaced by a confirm prompt.
- Prompt:
  - "क्या यह सही दफ़्तर है? {suggestion}"
  - "Is this the right office? {suggestion}"
- Buttons:
  - "हाँ, यही / Yes, this one", which sets department.first and department.en to the suggestion;
  - "नहीं, दूसरा बताऊँगा / No, I'll name it", which shows today's department prompt (D-60).
- Saying or typing an office name instead is treated as his own department answer, exactly as today.
- An accept phrase (D-2 yes words) counts as "Yes, this one".

**Rules that still apply to the suggestion:**
- the D-63 and D-69 state check (if it fires, treat the suggestion as null);
- the D-62 Latin-letters rule;
- My RTIs and the .ics use it as the department.

**No suggestion.** If there is no key, the call fails or times out, or the value is null or invalid, the flow is exactly today's flow, with no visible difference.

**Output screen.** The D-63 note stays: "Department (as you said it): X. Jawab has not checked this name on RTI Online." When the suggestion was accepted, the wording is unchanged; the citizen confirmed it.

**D-1 and the RTI text.**
- The LLM still writes no fixed RTI text.
- The department goes only where his own department answer would go.
- The suggestion is shown to him and confirmed before use.

**Cut rule.** If this is not through QA and review by 11:00 pm IST, it is dropped whole, and the live app stays at e2f17e4.

## D-72. Rulings on the D-71 build (30 Nov night, main session)

1. **The confirm prompt and the prompt budget.** The confirm prompt does not count towards the three-prompt budget, because it is a confirmation, not a question. AC-117's "at most three" counts department and information prompts only.
2. **"No" said or typed at the confirm.** When the reply is "no", "nahi", "nahin" or "नहीं" alone (case-insensitive, punctuation ignored), it means "No, I'll name it" and shows today's department prompt. It is never stored as a department.
3. **The wait moving earlier is accepted.** The confirm or department prompt may now appear only after the questions reply.
4. **Double tap.** `onPickSuggestion` ignores a second tap while the first one is being handled.

## D-73. Review fixes for D-71 (30 Nov night)

These fixes come from the code review.
- **Yes-word followed by an office name.** At the confirm, an accept phrase counts as "Yes, this one" only when the whole reply is at most 3 words. So "haan theek hai" accepts the suggestion, but "Haan, Ministry of Finance" is his own department answer.
- **"नही" without the chandrabindu.** It is added to the D-72 bare "no" forms.
- **Suggestion with no letters.** A suggestion must contain at least one Latin letter. This is checked on the server and again on the client.
