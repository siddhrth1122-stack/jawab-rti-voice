# Jawab

Jawab helps a person in India write an RTI (Right to Information) application by voice or by typing, in Hindi or English. You choose your speaking language, tap the button, tell your story and tap again to stop ("my PF money has been stuck since March"). Jawab works out which central-government case it is, asks for anything missing (application number, date), reads the draft back to you, and lets you change it by voice. At the end you get the RTI text in Hindi and English, ready to copy into RTI Online, with the ministry and public authority to pick, the filing steps, the fee, and a calendar reminder for the first-appeal date.

It covers eight central-government cases: PF / EPS pension, passport, income tax refund, central government pension, NPS, ESI, Aadhaar and post office. Jawab drafts your RTI application. It does not give legal advice.

The aim is to get your stuck case resolved, with an RTI as one lever, starting with PF.

## PF: what to do first

For a stuck PF claim, the PF draft carries what you said about the claim: the form, the date, the claim ID, the amount, the EPFO office, your UAN, and whether the claim was rejected (and how many times), is pending, or you don't know. It asks four PF-specific questions. The output screen then shows the order to act in:

1. Today: file the complaint below on the EPFO grievance portal.
2. If it is not resolved, file the RTI below on RTI Online.

Below that, Jawab gives the complaint text in English, written from the same facts as the RTI and kept to the characters RTI Online accepts, with a "Copy complaint" button; the text itself is in a closed fold. You file it yourself. The EPFO grievance portal is EPFiGMS (https://epfigms.gov.in). These portal details are unverified: Jawab has not filed a grievance there itself (docs/research.md, section 8). Line 2 gives no number of days to wait, because no source for that number (N) could be checked, so N is unverified and left out.

## State and city bodies

Jawab drafts RTIs for central-government bodies only. If your story names a state or city body (for example a municipal corporation, a gram panchayat, the police, an RTO or the land records office), Jawab stops right after the story, before any question, and says that this looks like a state government matter, with how to apply to the state instead.

## Run it

```
docker compose up
```

Then open http://localhost:3000 in Google Chrome. No `.env` file and no keys are needed.

To use your own keys, copy `.env.example` to `.env`, put in the keys you have, blank out the placeholder of any key you do not have, and run `docker compose up` again; Compose reads `.env` from this folder. Never commit `.env`; it is in `.gitignore`.

Without Docker (Node.js 24 or later, no other dependencies): `npm start`. This does not read `.env`, so export the variables in your shell first. Tests: `npm test`.

## Environment variables

Every variable is optional. They are listed in `.env.example`.

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API key. When set, Jawab uses Claude (AI mode) to understand the story and voice corrections. When unset, it uses its built-in rules. |
| `ANTHROPIC_MODEL` | Claude model ID. Blank means `claude-haiku-5-5`. |
| `ANTHROPIC_BASE_URL` | Claude API base URL. Blank means `https://api.anthropic.com`. Only change it to point at a test stub. |
| `WISPR_FLOW_API_KEY` | Wispr Flow organisation API key. When set, speech is turned into text by Wispr Flow instead of Chrome's built-in speech recognition. |
| `WISPR_FLOW_API_URL` | Wispr Flow REST endpoint. Blank means `https://platform-api.wisprflow.ai/api/v1/dash/api`. |
| `STT_PROVIDER` | Speech-to-text provider. The only supported value is `sarvam` (Sarvam AI). |
| `STT_API_KEY` | Sarvam AI API key. With `STT_PROVIDER=sarvam` and this key set, the browser records your voice and the server sends the audio to Sarvam AI for speech to text, on every browser. The same key is used for reading aloud: spoken lines come from Sarvam AI text to speech, and the browser's own voice is used if that fails or takes over 10 seconds. Blank means not set. |
| `PORT` | Listening port when run without Docker. Blank means 3000. With Docker the port is always 3000. |

The keys stay on the server. The browser only learns whether each service is available (`GET /api/config` returns `{"wispr": true/false, "llm": true/false, "stt": true/false, "tts": true/false}`).

Speech to text uses the first of these that is available: Sarvam AI (when `STT_PROVIDER` and `STT_API_KEY` are set), then Wispr Flow (when its key is set), then the browser's own speech recognition where it exists, then typing.

## No-key mode

With no keys set, the whole flow still works:

- **Speech to text:** Chrome's built-in speech recognition, in Hindi (hi-IN) or English (en-IN) as you choose on the main screen. You can also type every answer. Use Google Chrome; other browsers without speech recognition show "Speech to text: key not set.", and you can still type your answers.
- **Understanding and corrections:** rule-based matching of keywords, numbers and dates in Hindi, Hinglish and English, with fixed follow-up questions.
- **Reading aloud:** the browser's own speech synthesis, in the chosen language: Hindi, or English with an en-IN voice (else any English voice). Next-step lines are shown, not spoken.

If a key is set but the service fails or is slow (Claude: no answer in 15 seconds), Jawab falls back to the same no-key behaviour for that step and the flow continues.

## What is stored

This build includes priority 2 (My details, D-38) and priority 3 (My RTIs, D-39).

Jawab stores only three things, and only in your browser's `localStorage`, never on a server:

- **Speaking language:** your speaking-language choice (Hindi, or English or Hinglish), kept in `localStorage` so it is already selected next time.
- **My details:** your name, address and mobile number, if you save them on the My details screen. They are added at the end of both RTI texts.
- **My RTIs:** for each draft you accept, the date it was made, the case, the public authority and ministry, and the Hindi and English texts as shown.

No audio and no transcript is stored. There is no database, no login and no cookies, and the server does not log what you say.

To delete them, use "Delete my details" on the My details screen, or "Delete this RTI" and "Delete all" on the My RTIs screen, or clear this site's data in your browser. "Start again" deletes neither.

Your voice goes to Google (Chrome), Wispr Flow or Sarvam AI (when its key is set, the audio goes through this app's server to Sarvam AI and is not stored), the text read aloud may go to Google's voice service (when the Sarvam AI key is set, it goes through this app's server to Sarvam AI instead and is not stored), and in AI mode the text of your story and answers goes to Anthropic. Details you speak on the My details screen still go through speech-to-text in the same way (with Wispr Flow, the audio passes through this app's server), but they are never sent to Anthropic.

## Live link

https://jawab-rti-voice.vercel.app

## Known limitations

- The demo video was recorded before the office-suggestion fix (D-71 to D-73). In the video, "I am not sure" is saved as the office. The live link now suggests the office (for example the Central Information Commission) and asks "Is this the right office?".
- On the "stuck application" path, the draft is addressed to the organisation's central CPIO, not the regional office that holds the file. The office you name is written into the PF text, but the RTI still goes to the central CPIO.
- No user tests have been run yet.

## How this was built

Siddharth dictated all his prompts, answers and instructions to Claude with Wispr Flow. Claude wrote this README and the pitch deck.
