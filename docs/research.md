# Research notes for the product manager

Collected by the main session on 28 Nov 2026 for Jawab (RTI by voice). Each item gives its source. "Verified" means checked against the named source today. "Not verified" means the figure could not be found in that source.

## 1. RTI law and format (RTI Act 2005; secondary guides, not the Act's text)

- **No fixed format.** Section 6(1) prescribes no format, and plain paper is fine. A typical application is addressed to the Public Information Officer (CPIO), has a subject line citing Section 6(1), lists the information sought as numbered items, and gives the applicant's name, address, citizenship and BPL status. Sources: [Vikaspedia template](https://en.vikaspedia.in/viewcontent/e-governance/about-rti-act-2005/rti-application-format-copy-paste-template?lgn=en), [IIT Guwahati sample](https://www.iitg.ac.in/rti/links/sampleApplicationRTI.pdf), [NIPHTR format](https://niphtr.mohfw.gov.in/sites/default/files/RTI-application-format.pdf).
- **Forwarding.** Some templates ask the office to forward the request under Section 6(3) if it doesn't hold the information ([IIT Guwahati sample](https://www.iitg.ac.in/rti/links/sampleApplicationRTI.pdf)).
- **Citizen charter.** Templates ask for the time limit "prescribed under the applicable rules or citizen's charter", and for the procedure followed on receiving an application ([Vikaspedia](https://en.vikaspedia.in/viewcontent/e-governance/about-rti-act-2005/rti-application-format-copy-paste-template?lgn=en)). No found sample asks for officers' names or designations, so that wording has to be drafted.
- **Fee.** Rs 10 for central public authorities. BPL applicants pay nothing under the RTI Rules 2012 and must upload a BPL card or certificate ([RTI Online guidelines](https://www.rtionline.gov.in/guidelines.php?appeal), [Vikaspedia online filing](https://en.vikaspedia.in/viewcontent/e-governance/about-rti-act-2005/file-rti-application-through-on-line)).
- **Reply deadline.** The CPIO must reply within 30 days of receiving the request (Section 7(1)). No reply by then counts as a deemed refusal (Section 7(2)). Where a third party is involved (Section 11) the limit is 40 days ([righttoinformation.wiki first appeal guide](https://righttoinformation.wiki/guide/applicant/first-appeal), [Vikaspedia no-reply guide](https://en.vikaspedia.in/viewcontent/e-governance/about-rti-act-2005/first-appeal-under-rti-what-to-do-when-there-is-no-reply?lgn=en)).
- **First appeal.** Filed under Section 19(1) within 30 days of the reply, or of the date the reply was due, so from day 31 onward. The First Appellate Authority can accept a late appeal for sufficient cause, and usually decides within 30 days (45 at most). A second appeal goes to the Information Commission within 90 days (same sources).

## 2. RTI Online portal (rtionline.gov.in)

- **Steps.** Submit Request, then read the guidelines and tick agree. Choose the Ministry/Department, then the Public Authority. Enter personal details and the request text, pay Rs 10 (net banking, card or UPI) or tick BPL and upload proof. Submit and note the registration number; confirmation comes by email and SMS. An email ID and mobile number are needed ([Vikaspedia](https://en.vikaspedia.in/viewcontent/e-governance/about-rti-act-2005/file-rti-application-through-on-line), [righttoinformation.wiki 2026 guide](https://righttoinformation.wiki/guide/applicant/application/file-online-rtionline-2026), [NACIN citizen user manual](https://nacin.gov.in/Documents/RTI/Voluntary%20Disclosure/(Annexure%203.2)%20User%20Manual%20RTI(Citizen%20Module).pdf)). Check the request-text character limit on the live form before setting a length cap; it was not verified.
- **Central bodies only.** The portal covers central bodies only. Applications to state bodies, including the Government of NCT of Delhi, are returned without a fee refund ([RTI Online guidelines](https://www.rtionline.gov.in/guidelines.php?appeal)).
- **Routing.** An application reaches the department's Nodal Officer, who forwards it to the CPIO (same source).

### Public authorities verified on RTI Online today

Checked on the portal's "Query for CPIO Details of Central Public Authorities" page (https://rtionline.gov.in/request/cpioDetails_rticorner.php) on 28 Nov 2026. Ministry name, then the public authority name exactly as the portal lists it:

| Stuck-application case | Ministry / Department on portal | Public Authority on portal |
|---|---|---|
| PF claim / withdrawal / transfer | Ministry of Labour & Employment | Employees Provident Fund Organisation |
| Passport | Ministry of External Affairs | MEA - Consular, Passport & Visa Division (CPV) |
| Income tax refund | Department of Revenue | Central Board of Direct Taxes |
| Central civil pension | Department of Expenditure | Central Pension Accounting Office |
| Pension grievance / policy (central) | Department of Pensions & Pensioners Welfare | Department of Pensions & Pensioners Welfare |
| Aadhaar enrolment / update | Ministry of Electronics & Information Technology | Unique Identification Authority of India |
| Post office (savings, money order, speed post) | Department of Posts | Department of Posts |
| ESI claim / benefit | Ministry of Labour & Employment | Employees State Insurance Corporation |
| Ex-servicemen matters | Department of Ex-Servicemen Welfare | Department of Ex-Servicemen Welfare |
| National Pension System | Department of Financial Services | Pension Fund Regulatory and Development Authority |

Also listed: separate Railway Recruitment Boards (by city), many Income Tax CCA regions and Director General offices, and Railway zones and divisions. Income tax refunds are processed at CPC Bengaluru, which is not listed as a separate public authority. CBDT is the listed parent.

## 3. Wispr Flow API (api-docs.wisprflow.ai, read 28 Nov 2026)

- **Access.** By approval only. The organisation must be approved before it gets dashboard access (contact enterprise@wisprflow.ai). Keys are created at platform.wisprflow.ai under API Keys and are shown only once.
- **REST call.** `POST https://platform-api.wisprflow.ai/api/v1/dash/api` with header `Authorization: Bearer <key>`. Body: `audio` (base64, 16 kHz mono 16-bit PCM WAV, up to 25 MB or 6 minutes), optional `language` (list of ISO 639-1 codes; a single entry forces that language), optional `context`. Response: `{id, text, detected_language, total_time, generated_tokens}`.
- **Browser use.** Browser MediaRecorder gives webm, so audio has to be converted to WAV. To call from the browser, the server mints a short-lived JWT via `POST /api/v1/dash/generate_access_token`, and the browser then calls `/api/v1/dash/client_api`. The org key must never reach the browser.
- **Hindi.** Hindi ("hi") support is **not confirmed** in the docs ("100+ languages", no list). Test it once a key is available.
- **Price and limits.** Usage-token billing with no stated free tier and no published rate limits.
- **Doc inconsistency.** The OpenAPI spec marks a deprecated `properties` object as required, but the prose and examples use top-level `language` and `context`. Verify against the live API.

## 4. Speech in the browser

- **Recognition.** Chrome's Web Speech API (`webkitSpeechRecognition`) sends audio to Google's servers and doesn't work in Firefox. Hindi is requested with `lang = "hi-IN"`. Hindi support was not re-verified here beyond common usage.
- **Speech output.** Uses `speechSynthesis`. Hindi voice availability depends on the browser and OS, so check `getVoices()` for a `hi-IN` voice at runtime.
- **HTTPS.** Microphone access needs HTTPS or localhost.

## 5. LLM

- Siddharth has Anthropic Claude API credits and chose the Claude API instead of a local LLM in docker (answer to Q2).

## 6. Hosting candidates (third-party comparisons, not verified on pricing pages)

- **Render.** Docker supported, HTTPS by default. The free web service sleeps after 15 minutes idle, causing cold starts, and may need a card ([Render Docker](https://render.com/hosting/docker), [flaviocopes free tiers, Sep 2026](https://flaviocopes.com/hosting-free-tiers/)).
- **Fly.io.** Turns a Dockerfile into a service with TLS. Whether new orgs get a free allowance is disputed ([Fly docker hosting](https://fly.io/learn/docker-hosting.md)).
- **Railway.** Reports conflict between $1 and $5 a month in free credit. Hobby plan is $5 a month.
- **Koyeb.** Free tier said to have no sleep mode.
- All of these need an account that Siddharth creates himself.

## 7. Market and context figures, checked against your research inputs

| Your input | Status | What was found |
|---|---|---|
| 40–60 lakh RTI applications a year (SNS/NCPRI estimate) | Partly verified | ThePrint opinion piece cites "between 40 and 60 lakh RTI applications are filed every year" ([ThePrint](https://theprint.in/opinion/in-15-years-rti-has-gone-from-indian-citizens-most-powerful-tool-to-an-act-on-life-support/447507)). Other estimates: CHRI (Venkatesh Nayak) 53–56 lakh, NCPRI about 60 lakh, activists 75–80 lakh ([freedominfo.org](https://freedominfo.org/2015/07/indians-file-4-5-rti-requests-annually-study-estimates)). It is contested and not an official total. |
| Under 3% of citizens have ever filed | Partly verified | Same ThePrint piece says "less than 3 per cent". This is a cumulative "ever filed" figure; the annual share is about 0.37–0.41% (CHRI, 2012–14). Transparency International India put the cumulative figure at 1.8%. |
| 1.86 lakh first appeals across the Union Government, 2024-25 (CIC via Counterview) | **Not verified** | The [Counterview article (Jun 2026)](https://www.counterview.in/2026/06/rti-at-21-study-flags-data-gaps-rising.html) on CHRI's study was found, but no snippet gave the total. It says first appeals were about 2.5 times rejections (about 58,500 rejections, so roughly 1.45 lakh+ appeals), and about 40% were pending at year end. Earlier benchmark: 1,62,990 in 2021-22 ([CHRI](https://humanrightsinitiative.org/blog/cics-latest-annual-report-rising-number-of-first-appeals-indicates-dissatisfaction-with-gois-rti-replies-is-highest-ever.html)). Open the full article before citing 1.86 lakh. |
| 3.85 lakh pending across 28 commissions on 30 Jun 2026 (SNS) | Partly verified | A ThePrint headline says "RTI at 21: 3.85 lakh cases pending" ([ThePrint](https://theprint.in/india/rti-at-21-3-85-lakh-cases-pending-procedural-hurdles-flagged-in-returned-appeals/3070554/)), but the scope was not confirmed. The SNS 2024-25 report card gave 4,13,972 pending across 29 commissions on 30 Jun 2025 ([ThePrint](https://theprint.in/india/rti-appeals-may-take-decades-to-come-up-for-hearing-in-some-information-commissions-report/2760660), [Down To Earth](https://www.downtoearth.org.in/governance/20-years-of-rti-act-here-is-the-report-card-on-the-performance-of-information-commissions-in-india)). |
| EPFO 796 lakh claims filed, 174 lakh rejected, 2024-25 | **Not verified** | Found: EPFO settled 5.08 crore claims worth Rs 2.05 lakh crore in FY 2024-25 ([Business Today](https://www.businesstoday.in/personal-finance/top-story/story/epfo-processes-record-508-crore-claims-worth-rs-205-lakh-crore-this-fiscal-463710-2025-02-06), [EPFO press release](https://epfindia.gov.in/site_docs/PDFs/EPFO_PRESS_RELEASES/06022025_EPFOAchievesSettlingOver_5CroreClaims_FY%20202425.pdf)). The rejection claims were 0.21% by regional offices and 1.11% by employers ([Upstox](https://upstox.com/news/personal-finance/latest-updates/epfo-settles-record-5-08-crore-claims-worth-over-2-lakh-crore-in-fy-2024-25/article-144507)). The settlement ratio was 70.7% (settled divided by received, as of 7 Mar 2025, via a Lok Sabha reply). The 796/174 lakh figures were not found; check the EPFO annual report directly. |
| 1.5 crore passport services in 2025 (MEA) | Verified | 1.5 crore passports and related services delivered in 2025, 1.39 crore of them passports ([NewsOnAir](https://newsonair.gov.in/1-5-crore-passports-and-related-services-delivered-to-indian-nationals-in-2025/), [PIB MEA](https://pib.gov.in/PressReleasePage.aspx?PRID=2333439)). Attributed to an MEA official at Passport Seva Divas. |
| 26.45 lakh CPGRAMS grievances redressed, 2024 (PIB) | Verified | 26,45,869 grievances redressed January–December 2024 ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2117810), [Deccan Herald](https://www.deccanherald.com/india/record-over-26-lakh-public-grievances-redressed-in-2024-union-minister-jitendra-singh-3453011)). A Rajya Sabha reply gives 28,33,836 for 2024, a different count. |
| 958 million active internet users, 548 million rural, 2025 (IAMAI-Kantar) | Verified | Internet in India Report 2025 ([Business Today](https://www.businesstoday.in/technology/news/story/indias-internet-user-base-tops-950-million-as-rural-growth-ai-drive-adoption-513353-2026-01-29), [YourStory](https://yourstory.com/2026/01/indias-internet-user-base-crosses-950-million-2025-iamai-report)). Rural users are about 57% of the base. |
| 57% of internet users prefer Indian-language content (IAMAI-Kantar) | **Not verified** | No source found for this. The 57% that appears in coverage is the **rural share** of users, not a language preference, so the two may have been mixed up. Do not cite it without the primary report. |

Additional context found:
- CIC 2024-25: about 58,500 RTI applications were rejected by central authorities, and applications rose 2.52% year on year. The Ministries of Finance, Education, Railways, Defence and Home accounted for 51.85% of first appeals ([Counterview](https://www.counterview.in/2026/06/rti-at-21-study-flags-data-gaps-rising.html)).
- SNS 2024-25: 18 of 29 commissions would take more than a year to dispose of an appeal.

## RTI Online live check (29 Nov 2026, Claude in Chrome)

- Guidelines page (rtionline.gov.in/guidelines.php?request), read live: "Only alphabets A-Z a-z number 0-9 and special characters , . - _ ( ) / @ : & ? \ % are allowed in Text for RTI Request application." So **Devanagari text cannot be pasted**, and the English text must not contain ₹, quotes, apostrophes, semicolons, "#", "+" or other symbols. This answers spec Open question 35. Text over 3000 characters must go as a PDF "Supporting document" (no spaces in the file name; do not upload Aadhaar/PAN, except a BPL card).
- Flow seen live: Submit Request → guidelines + "I have read and understood" tick → page asking Email (mandatory, for OTP), Mobile (optional) and a security code (CAPTCHA) → OTP → form. Stopped there (CAPTCHA and personal email).
- From righttoinformation.wiki (third party, updated 26 Nov 2026), not verified live: pick public authority from a drop-down or search; name, address, PIN, email, mobile; citizenship India; BPL tick + BPL card PDF; request text ≤3000 chars, plain text, numbered points; supporting PDF ≤1 MB; pay Rs 10 by UPI/net banking/card; registration number like DOPTD/E/2026/XXXXX. Common mistakes: wrong similar-sounding authority, smart quotes, >3000 chars, PDF >1 MB, closing the browser mid-payment.
- An RTI does not need any application or claim number: it can ask for information about anything held by the authority. The number only helps the PIO find a specific file.

## Sarvam AI API check (30 Nov 2026, from docs.sarvam.ai)

Speech to text:
- Endpoint: `POST https://api.sarvam.ai/speech-to-text`, multipart/form-data.
- Auth header: `api-subscription-key`.
- Fields:
  - `file`
  - `model`: `saaras:v4` (the default)
  - `mode`: transcribe (default), translate, verbatim, translit or codemix
  - `language_code`: hi-IN, en-IN or `unknown` for auto-detect
- Audio: 16 kHz mono 16-bit WAV is the preferred format. WebM, OGG, MP3 and M4A are also accepted.
- **Maximum 30 seconds of audio per synchronous request.** Longer audio returns a 400.
- Response: `{ request_id, transcript, language_code, language_probability }`.
- Sources:
  - https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api
  - https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/specify-language-codes

Text to speech:
- Endpoint: `POST https://api.sarvam.ai/text-to-speech`, JSON body.
- Same auth header.
- Body fields:
  - `text`: 1 to 2500 characters
  - `language_code`: hi-IN or en-IN (not target_language_code)
  - `model`: `bulbul:v3` (the default) or `bulbul:v4-flash`
  - `speaker`: lowercase, and must be valid for the model
  - `pace`: 0.5 to 2
  - `speech_sample_rate`: default 22050
  - `output_audio_codec`: wav (default) or mp3
- bulbul:v3 speakers include priya, ritu, neha, shubh, aditya and rahul. The reference page does not say which language each voice is for. bulbul:v4-flash personas follow the pattern name_lang_style (e.g. shubh_enhi_ads); the full catalog is at /text-to-speech/voices, which was not read.
- A speaker that doesn't match the model returns a 400 listing the valid speakers.
- Response: `{ request_id, audios: ["<base64>"] }`; decode `audios[0]`. The errors page shows `audios[0].audio` instead, which conflicts with the reference; the reference is followed.
- Sources:
  - https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert
  - https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api

Errors:
- 400 bad request
- 402 credits exhausted
- 403 bad key (not 401)
- 429 rate limit
- 500, 502 and 503 are retryable

Limits and pricing:
- Pay-as-you-go: STT 60 req/min, TTS 60 req/min.
- Free credit: ₹100 at signup.
- STT costs ₹0.49 per minute. TTS costs ₹3 per 1000 characters on bulbul:v3 and ₹2 on bulbul:v4-flash.
- Sources:
  - https://docs.sarvam.ai/api/getting-started/errors-troubleshooting
  - https://docs.sarvam.ai/api/getting-started/pricing

Live check with Siddharth's key (30 Nov 2026, 11:20 IST):
- TTS with bulbul:v3, speaker priya, hi-IN, speech_sample_rate 16000:
  - returned HTTP 200 in 1.4 s, with keys `request_id` and `audios`;
  - `audios[0]` is a plain base64 string, as the reference says; it decodes to 16 kHz mono 16-bit PCM WAV.
- STT with saaras:v4, mode transcribe, hi-IN, on that WAV:
  - returned HTTP 200 in 0.44 s;
  - the response had `request_id`, `transcript` and `language_code`, and no `language_probability`.
  - The transcript was correct, but Sarvam wrote the spoken "तीन" as the digit "3".
- Speaker "anushka" returned 400 on bulbul:v3. The error message lists the valid bulbul:v3 speakers: aditya, ritu, ashutosh, priya, neha, rahul, pooja, rohan, simran, kavya, amit, dev, ishita, shreya, ratan, varun, manan, sumit, roopa, kabir, aayan, shubh, advait, anand, tanya, tarun, and more.

Developer live check through the shipped code (30 Nov 2026, `node --env-file=.env`, calling `server/sarvam.js` with `readConfig()`; the key was not printed):
- STT (`sarvamTranscribe`, saaras:v4, en-IN) on a 3.4 s 16 kHz mono 16-bit WAV made with macOS `say` and `afconvert` (109,406 bytes, passes `checkWav`): HTTP 200 in 0.6 s, one piece, `outcome=ok`. Transcript: "My passport application has been stuck for 3 months." (spoken "three" again came back as the digit "3").
- TTS (`sarvamSpeak`, bulbul:v3, speaker `priya`, en-IN, `speech_sample_rate` 22050, wav) on "Please tell me which office you want information from.": HTTP 200 in 1.3 s, `parts=1 outcome=ok`, 131,756 bytes of 22.05 kHz mono 16-bit PCM WAV. Speaker `priya` works for en-IN, so `ritu` is not needed (D-68 Q-S2).

## 8. Final round: EPFO grievance portal, N, consultant fees, figures (13 Dec 2026, 00:30 IST, developer)

Read with curl and web search from this session. Hosts reachable: epfigms.gov.in, pgportal.gov.in, sansad.in. Hosts refused by this session's network: www.epfindia.gov.in (redirects to www.epfo.gov.in), www.pib.gov.in (pib.gov.in redirects there), eparlib.sansad.in. Anything only seen in a search-result snippet is marked unverified.

**Grievance portal (status: unverified).**
- Name: **EPFiGMS (EPF i-Grievance Management System)**. URL: **https://epfigms.gov.in**. Both read on the portal's own home page (title ":: EPFiGMS :: Home"), which says "EPFiGMS is a customised portal of EPFO with an aim to redress grievances for the services provided by EPFO" and offers Register Grievance, Send Reminder, View Status and Upload Grievance Document.
- Marked unverified because Jawab has not filed a grievance there: the PF Member form needs a UAN and an OTP, so its grievance field was not seen.

**Grievance text field limit (status: unverified).**
- On the "Others" form (https://epfigms.gov.in/Grievance/OtherGrievance, read 13 Dec 2026), the field `GrievanceDescription` has `data-val-maxlength-max="4000"` ("Grievance description should be of maximum 4000 characters.").
- Same field, allowed characters (regex `^([A-Za-z0-9 \,\.\-_\(\)\:\&\/\@\s]+)$`): "Alphabet A-Z, a-z, number 0-9 and special characters , . - _ ( ) / : & @ only are allowed in grievance description."
- Not seen on the PF Member form (behind OTP). **Limit recorded: 4000 characters.**

**Claim settlement time (context, not N).** The portal's form script (https://epfigms.gov.in/Scripts/Custom/GrievanceMaster.js, read 13 Dec 2026) shows this message: "As per Para 72(7) of the EPF Scheme 1952, claims are required to be settled within 20 days from the date of receipt … you may wait until the expiry of 10 days of claim filing, before raising a grievance".

**N, days to wait for the grievance before the RTI (status: not recorded).** A web search snippet attributes to the EPFO Citizens' Charter (www.epfindia.gov.in/site_docs/PDFs/MiscPDFs/CitizenCharter.pdf) "a general time limit for settlement of any grievance shall be 7 working days". The document could not be opened here (host refused), and it gives working days, not days. **No N is recorded**, so order line 2 has no number of days (spec §3.11.7).

**PF consultants' fees (status: unverified).** Search snippets only: a consultancy's blog (kustodian.life/resources/pf-epf-consultant-charges-price) says there is no standard pricing, with flat fees of about Rs 5,000–10,000 or about 2–3% of the PF amount, and add-on charges or bribes that can bring the total to 20–30% of the claim. Not opened; a vendor's own claim. Search snippets also attribute to EPFO that claim filing and the grievance process are free and that members should not pay agents or cyber cafes (not opened).

**Figures (status: unverified; search snippets only).**
- FY 2024-25: 16,01,202 grievances received on EPFiGMS and 1,74,328 on CPGRAMS; "98% of the grievances were redressed within timelines" (attributed to PIB release PRID 2136592, June 2025; page not opened).
- July 2025: EPFO wants no complaint to stay unattended for more than 7 days (Business Today, 11 Jul 2025; not opened).
- The section 7 figures above keep their own status.
