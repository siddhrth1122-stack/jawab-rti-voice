# Design: Jawab, RTI by voice

Sources: /Users/siddharthprakash/Desktop/RTI/spec.md (including section 3.7, the 28 Nov change) and /Users/siddharthprakash/Desktop/RTI/docs/decisions.md (D-1 to D-40). The design system is D-16, with its colour, decoration, "one screen, one task" and type-size rules replaced by D-35 and D-36 (D-34). All wording is taken word for word from D-1, D-7, D-17, D-18, D-19, D-24, D-25, D-27, D-28, D-29, D-31, D-33 and D-36 to D-40. This file adds no new wording except the product name "Jawab", used in the top bar.

**28 Nov change, how this file is organised.** Sections 3 to 6 (S1, S2, S3) are updated in place for priority 1 (must ship: colour, tracker, headings, summary card). Section 6A is **priority 2** (my details, D-38). Section 6B is **priority 3** (My RTIs, D-39). If priority 3 is dropped, delete section 6B and every My RTIs element named elsewhere; if priority 2 is dropped, delete section 6A and every my-details element (D-34 cut rule). Elements that exist only for priority 2 or 3 are marked **[P2]** or **[P3]**.

## 0. Assumptions

1. **Design system.** The design system is D-16 (plain HTML, one hand-written CSS file and vanilla JS, no framework, no CDN) with the D-35 palette and D-36 layout on top. The core build already exists, so these existing pieces are reused and only restyled: in /Users/siddharthprakash/Desktop/RTI/public/styles.css the classes `.pair` (`.hi` and `.en` lines), `.card`, `.message`, `.btn` (`.primary`, `.secondary`), `.bottom-bar`, `.hold` and `.hold-label`, `.status`, `.error-list`, `.copy-msg`, `.where`, `.group`, `.steps`, `.case-list`; in /Users/siddharthprakash/Desktop/RTI/public/index.html the screens `#s1`, `#s2`, `#s3`, the `#hold` button, `#prompt-area`, `#transcript`, `#draft`, `#message-card`. Each is named where it is reused. New components (top bar, step tracker, next-step callout, how-it-works strip, summary card, row list) are defined here. Tokens are the D-35 custom properties, which replace the current `--accent`, `--accent-tint`, `--line` and `--disabled-bg` in styles.css.
2. **Screens.** There are six screens:
   - the main (voice) screen (AC-1);
   - the no-draft screen (D-22 calls the D-7d and D-7e outcomes "no-draft screens");
   - the output screen (spec §3.1 step 5);
   - **[P2]** the my details screen (D-38);
   - **[P3]** the My RTIs list screen and the My RTI entry screen (D-39).

   Follow-up, read-back, microphone denied and so on are states of the main screen, not separate screens. The screens marked P2 and P3 have no step tracker (D-36, D-38).
3. **One button.** Every voice turn uses the single hold button (D-20).
4. **No typed input.** There is no text input or editor anywhere. All text is read-only and selectable (non-goals, D-7a, D-7h).
5. **No key status.** No screen shows which mode (Chrome, Wispr Flow, rule-based or LLM) is in use. "key not set" appears only in state M-I (D-15, AC-8).
6. **Hindi and English lines.** When a string has a Hindi and an English line, Hindi is on top and English underneath. Only the Hindi line is spoken (D-17).
7. **Design choices not dictated by the D-n decisions.** These are marked **[designer choice]** where they appear and are listed in section 8. Questions that are still open are in section 9.

---

## 1. User flow

1. **Open.** He opens http://localhost:3000 or the live link. The main screen appears in state M-0 (ready): top bar, step tracker at step 1, the heading, the next-step line, the D-27 opening line, [P2] [P3] the My details and My RTIs buttons, the "how it works" strip, notices, and the hold button (always visible in the bottom bar). At every step the tracker shows where he is, the heading says what the screen is for, and the next-step line says what to do. If the browser has no speech recognition and no Wispr Flow key is set, it shows M-I instead and the flow stops there (D-7i).
2. **Speak the story.** He presses and holds the button (M-REC), speaks, and releases.
   - Recording stops on release, or on its own at 120 s (D-7m).
   - On the very first press the browser may ask for microphone permission. That press records nothing. If he allows, the button returns to Ready and he holds it again to speak. **[designer choice]** If he denies, the screen shows M-MIC (D-7a).
3. **Working.** After release the button shows "Working…" and is disabled (M-WORK) until the next prompt is ready. His transcript appears on screen as soon as it exists (AC-10).
4. **The app replies.** The next prompt appears as text and is spoken if a Hindi voice exists (M-SPEAK, then M-ASK). It is one of these:
   - a **follow-up** asking for all missing facts in one prompt (D-17 table, or the AC-17 pension prompt, or the D-7g two-case prompt, each combined per D-25). This counts as a round, at most three;
   - a **non-round message**: D-7b (empty or under 2 words), D-7f (other language) or D-7k speak-again. He speaks again;
   - **no draft**: D-7e (state matter) or D-7d (no match after three rounds). The no-draft screen appears, and "Start again" returns to step 1;
   - **read-back** (M-READ): when all facts are known, marked "pata nahi", or three rounds are used.
5. **Answer follow-ups.** He holds and answers. Steps 3 and 4 repeat. A fact he gave or marked "pata nahi" is never asked again (AC-14, AC-16). The case is the exception: "pata nahi" never marks it not given (D-25).
6. **Read-back.** The Hindi draft is shown (D-21) and the D-17 read-back script is spoken.
7. **Accept or correct.** He holds and replies:
   - **accept phrase (D-2):** the output screen appears;
   - **understood correction:** the draft updates, and read-back repeats from step 6;
   - **removing the last question:** the AC-21 refusal is played. The draft is unchanged and he replies again;
   - **not understood:** the D-7h message is played and the draft is unchanged. From the second such reply in a row, the editing note is shown as well.
8. **Output.** He sees the ready-to-file status, presses a copy button and pastes the text into RTI Online himself. He downloads the 30-day reminder (.ics). "Start again" clears the session's facts, transcripts and draft, and returns to M-0 (D-22 as amended by D-40). It does not delete saved details or past RTIs. After he presses the reminder button, the tracker shows all six steps done.

### 1A. Priority 2 flow: my details (D-38)

1. From the main screen (M-0) he presses "मेरी जानकारी / My details", or from the output screen he presses "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" (shown only when no details are saved).
2. **No details saved:** the details screen opens in capture. The three prompts come one at a time (name, address, mobile). Each is shown and spoken, he answers with the hold button, and each transcript is shown. "छोड़ें / Skip" or a D-7l phrase skips a field. A bad address or mobile answer plays its message and the field is asked again, with no limit on retries.
3. **Details saved:** the screen opens directly in review with the saved values.
4. **Review:** each field shows its value or "नहीं दिया / Skipped", with "फिर से बोलें / Speak again" (this captures that one field, then returns to review). "सेव करें / Save" stores the details. "सेव हो गया / Saved" is shown.
5. **From the output screen:** after Save the app returns to the output screen with both texts rebuilt, the checks re-run and (with P3) that draft's saved entry updated.
6. **Delete:** "मेरी जानकारी मिटाएँ / Delete my details" changes to "पक्का मिटाएँ? / Confirm delete"; a second press removes the details.
7. **Leave:** "वापस / Back" returns to where he came from without saving (see choice N-5).

### 1B. Priority 3 flow: My RTIs (D-39)

1. Each time an accepted draft reaches the output screen for the first time, an entry is saved silently (no screen element, except the failure message).
2. On the main screen he presses "मेरे RTI ({n}) / My RTIs ({n})". The list opens, newest first, with the browser-only line.
3. He taps a row to open the entry: the saved Hindi and English texts with copy buttons.
4. He can delete one RTI from the entry screen, or all from the list, each with a second "पक्का मिटाएँ? / Confirm delete" press.
5. "वापस / Back" returns from entry to list, and from list to the main screen.

---

## 2. Screens

| # | Screen | Reached from | Leaves to |
|---|---|---|---|
| S1 | Main (voice) screen, states M-0 to M-READ | page load, "Start again" | S2, S3 |
| S2 | No-draft screen (variants D-7d, D-7e) | S1 | S1 via "Start again" |
| S3 | Output screen | S1 (accept phrase at read-back) | S1 via "Start again"; [P2] S4 via "Add my details" |
| S4 **[P2]** | My details screen (capture, review) | S1 (M-0), S3 | S1 or S3 via "Back" or, from S3, via Save |
| S5 **[P3]** | My RTIs list | S1 (M-0) | S1 via "Back"; S6 by tapping a row |
| S6 **[P3]** | My RTI entry | S5 | S5 via "Back" or after delete |

The session (facts, transcripts, draft) is not stored. Only [P2] saved details and [P3] saved RTIs persist, in the browser's `localStorage` (D-38, D-39, D-40). A reload always lands on S1 in M-0 (or M-I).

---

## 3. Visual system (D-16)

### 3.1 Tokens

**Colour (D-35, values final).** Each token is a CSS custom property in `/Users/siddharthprakash/Desktop/RTI/public/styles.css`. Ratios are my estimates from the hex values; AC-57 is checked by QA with a contrast tool, and any pair that fails is darkened and recorded here (D-35).

| Token | Value | Use | Text contrast (est.) |
|---|---|---|---|
| `--bg` | #FFF8F0 | page background (warm cream) | n/a |
| `--surface` | #FFFFFF, border #E5E7EB | cards: summary, RTI texts, transcript, draft, strip, list rows, next-step callout | n/a |
| `--text` | #1F2937 | body and Hindi lines | 13.7:1 on bg |
| `--text-muted` | #4B5563 | English lines, dates, transcript | 7.1:1 on bg, 7.5:1 on surface |
| `--primary` (saffron) | #C2410C, white text | hold button "ready", copy, download, save and other primary buttons, the callout's left bar | white on it 5.2:1 |
| `--info` (navy) | #1E3A8A, white text | top bar, headings, current tracker step, hold button "listening" | white on it 10.4:1; on bg 9.8:1 |
| `--speaking` (violet) | #6D28D9, white text | hold button "speaking" | 7.1:1 |
| `--thinking` (grey) | #4B5563, white text | hold button "working" | 7.5:1 |
| `--disabled` | #E5E7EB, text #4B5563 | hold button "disabled" | 6.0:1 |
| `--success` (green) | #047857, white text or on #FFFFFF | "Ready to file: Yes", done tracker steps, "Copied", "Saved" | 5.5:1 on white |
| `--warning` | text #92400E on #FEF3C7 | "Ready to file: No", failed checks, "Not given", the delete confirm state | 6.4:1 |
| `--error` | text #B91C1C on #FEE2E2 | all D-7 messages, storage-failure messages, copy failure | 5.2:1 |

No colour outside this table is used. Outline buttons use `--primary` text on `--bg` (4.9:1). State is never shown by colour alone (D-35): each hold-button state keeps its label, and each tracker step has a mark.

**Type (D-35, at most four sizes).** One font stack: `system-ui, "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`. Line height 1.6 everywhere.

| Size token | px | Weight | Used for |
|---|---|---|---|
| `--fs-heading` | 24 | 700 | "Jawab" in the top bar (white); Hindi line of each screen heading (`--info`); Hindi line of the ready-to-file status |
| `--fs-prompt` | 20 | 500 | the current prompt's Hindi line (follow-ups, read-back sentences, nudges); the English line of the ready-to-file status |
| `--fs-body` | 18 | 400 | every other Hindi line (explanations, next-step lines, buttons, notices, labels); the English line of each screen heading; the transcript; RTI texts; values |
| `--fs-small` | 16 | 400 | the English line under every other Hindi line (`--text-muted`; white on filled buttons); the tracker text; notices |

Rule for paired strings: the English line is always smaller than its Hindi line. Nothing is below 16 px. **[designer choice, replaces the old 28/22/18 sizes so the main screen is more compact]**

**Spacing.** The scale is 8 px: 8, 16, 24, 32, 48, 64.
- Screen side padding: 16 px at widths up to 400 px, and 24 px above that.
- Gap between blocks: 16 px (was 24; compact).
- Gap between a Hindi line and its English line: 0.
- Card padding: 16 px.

**Shape.**
- Cards (`.card`): radius 16 px, 1 px #E5E7EB border, `--surface` fill, no shadow. Coloured cards (success, warning, error) use the fill and text colours in the table and the same radius, with a 4 px left bar in the text colour.
- Rectangular buttons (`.btn`): radius 16 px, full content width, minimum height 72 px (two lines, 18 and 16 px at 1.6, is about 55 px, plus 8 px top and bottom). Primary: `--primary` fill, white text. Secondary: transparent, 2 px `--primary` border, `--primary` text.
- Focus: a 3 px `--info` outline, offset 2 px, on every tappable element.

**Layout.**
- One column, content at most 480 px wide, centred on a laptop.
- No sideways scrolling at 360 px.
- Long Latin strings break inside words where needed, such as the portal names and rtionline.gov.in.
- **Top bar:** a full-width `--info` bar, 48 px high, "Jawab" in white, `--fs-heading`. It scrolls away with the content. "Jawab" in the bar is plain text, not a button, on every screen.
- **Fixed bottom bar** (`.bottom-bar`) on S1 and S2 only: fixed to the viewport bottom, `--bg` fill, 1 px #E5E7EB top border. It holds the hold button (S1) or "Start again" (S2). It never scrolls. The scrolling content has bottom padding equal to the bar height plus 16 px. This is what keeps the 160 px hold button on screen without scrolling (see 4.1).

**Motion.** The only animation is the listening pulse (3.2). With `prefers-reduced-motion`, the ring is shown static. **[designer choice]**

**Icons (D-35).** Inline SVG only, no images, no illustrations, no gradients:
- one microphone, 40 px, inside the hold button;
- one tick, 16 px, in done tracker segments;
- three icons, 32 px, in the "how it works" strip: a hand pressing a button (item 1), a speech bubble (item 2), a clipboard (item 3). **[designer choice]**

### 3.2 The hold button (the focal element on S1)

The button (`.hold`, `#hold`) is a **160 px** circle (D-35 minimum) with the 40 px microphone centred in it. Its two-line label (`.hold-label`: Hindi at 18 px in `--text`, English at 16 px in `--text-muted`) sits 8 px below the circle, centred. The same button and bar are used by S1 and by the [P2] my details capture.

| State | Circle fill / icon | Label (D-17) | Enabled |
|---|---|---|---|
| Ready | `--primary` / white | दबाकर रखें और बोलें / Hold and speak | yes |
| Listening | `--info` / white, plus a pulse ring: `--info` at 30% opacity, growing from 160 to 208 px and fading, 1.2 s loop | बोलिए… छोड़ने पर रुकेगा / Listening… release to stop | yes (held) |
| Working | `--thinking` / white | सोच रहा हूँ… / Working… | no |
| Speaking | `--speaking` / white | बोल रहा हूँ… दबाकर अपनी बात कहें / Speaking… hold to reply | yes |
| Disabled | `--disabled` / #4B5563 | दबाकर रखें और बोलें / Hold and speak, in `--text-muted` **[designer choice: D-17 has no disabled label, so the ready label is reused and the reason is shown in the message card above]** | no |

Each state is shown by both colour and label, never by colour alone (D-35).

**Bar height (the 360 × 740 requirement).** The bottom bar is 8 px padding + 160 px circle + 8 px gap + 55 px label (one Hindi line, one English line) + 8 px padding = **239 px**, about 240 px. If a label wraps (the longest, "बोल रहा हूँ… दबाकर अपनी बात कहें", may take two lines at 360 px), the bar grows by about 29 px, so at most about 270 px. Because the bar is fixed to the viewport, the whole circle is on screen at any scroll position: on a 360 × 740 screen it spans y = 508 to 668 and 500 px stay above it for content. Nothing above it can push it down.

Interaction:
- Pressing down (mouse or touch) starts recording. Releasing anywhere on the screen stops it. Sliding the finger off the circle does not stop it. **[designer choice]**
- A long press must not open the text-selection or context menu.
- At 120 s, recording stops exactly as if he had released (D-7m).
- Pressing while in Speaking cancels the speech and starts recording at once (D-20).

### 3.3 Message card

This card (`.card.message`, `#message-card`) is used for every D-7 message (D-35: "D-7 error messages use `--error`"; AC-56) and for the storage-failure messages (D-38, D-39).
- `--error` card: fill #FEE2E2, text `--error` (#B91C1C), a 4 px left bar in `--error`. Both the Hindi and the English line are in `--error`, sized per the paired rule.
- Any action button (for example "Try again") sits inside the card below the text, as a primary button.
- D-7a, D-7i and D-7k-with-no-Chrome replace the prompt area and block the hold button, as before. The conversational nudges (D-7b, D-7f, D-7h, D-7k speak-again) use the same `--error` card but appear in the prompt area, do not block the hold button and do not change the tracker step (D-36). **[designer choice: the old design showed nudges as plain text; D-35 and AC-56 now colour all D-7 messages]**
- The AC-21 refusal is not a D-7 message. It is a `--warning` card (fill #FEF3C7, text #92400E).

### 3.4 New components (D-35, D-36, D-37)

**Screen frame (D-36).** Every flow screen (S1, S2, S3) stacks, top to bottom: top bar, step tracker, heading, explanation line, the prompt or content, the latest transcript, the next-step line. S1 and S2 then have the fixed bottom bar. Exceptions are in 4.1 (main screen, steps 1) and are marked as designer choices. Earlier turns are never shown as a chat log.

**Step tracker (compact).** One row, 8 px above and below.
```
 [ ✓ ] [ ✓ ] [ 3 ] [ 4 ] [ 5 ] [ 6 ]      six equal segments, 28 px high,
 चरण 3 / 6: ड्राफ़्ट जाँचिए                  4 px apart, full content width
 Step 3 of 6: Check the draft               text 16 px, centred under the row
```
- Done segment: `--success` fill, white tick. Current: `--info` fill, white number. Upcoming: `--surface` fill, 2 px `--text-muted` outline, `--text-muted` number. So done, current and upcoming differ by mark and fill, not by colour alone (AC-51).
- Text: "चरण {n} / 6: {name_hi}" in `--text`, "Step {n} of 6: {name_en}" below in `--text-muted`, using the D-36 names. Total height about 96 px.
- Step 6 (after the .ics button is pressed): all six segments show the tick, text "चरण 6 / 6: रिमाइंडर" / "Step 6 of 6: Reminder".
- The P2 and P3 screens, and nothing else, have no tracker.

**Heading block.** Hindi `--fs-heading` in `--info`, English `--fs-body` in `--text-muted`. Wording from the D-36 table for the screen.

**Explanation line.** Plain pair on the page background: Hindi `--fs-body` in `--text`, English `--fs-small` in `--text-muted`. On S1 step 1 it is the D-27 line.

**Next-step line (callout).** A `.card` with a 4 px `--primary` left bar, Hindi `--fs-body` in `--text`, English `--fs-small` in `--text-muted`. It starts with "अब:" / "Now:" as the D-36 wording does. It is on screen only, never spoken. The wording changes with the screen (D-36 table and its D-7a and D-7i overrides).

**"How it works" strip (D-36).** A `.card` holding three rows, numbered 1 to 3. Each row: a 24 px `--info` badge with a white number, a 32 px `--info` icon, then the pair (Hindi `--fs-body`, English `--fs-small` muted). The three items are the D-36 wording, word for word:
1. बटन दबाकर रखें और अपनी समस्या बोलें। / Hold the button and tell your problem.
2. Jawab के सवालों के जवाब दें। / Answer Jawab's questions.
3. RTI कॉपी करें और RTI Online पर फ़ाइल करें। / Copy the RTI and file it on RTI Online.

**Summary card (D-37).** See 6.2 item 2.

---

## 4. S1, the main (voice) screen

**Purpose.** Hold one voice conversation: the story, the follow-ups, then read-back and accept or correct. It shows where he is (tracker), what the screen is for (heading, explanation), what to do next (next-step line) and the one big button. Earlier turns are never shown as a log (D-36).

### 4.1 Layout

Main screen, state M-0, 360 px wide (colours in brackets):

```
+--------------------------------------+
| Jawab                      [navy bar]|  top bar 48 px, white text
| [1][2][3][4][5][6]   [1 navy, rest   |  tracker, about 96 px, with the text
|  चरण 1 / 6: बोलिए     outlined]       |  "चरण 1 / 6: बोलिए" and
|  Step 1 of 6: Speak                  |  "Step 1 of 6: Speak"
| अपनी अटकी अर्ज़ी के लिए RTI बनाइए     |  heading (navy, 24 px)
| Make an RTI for your stuck           |  English 18 px muted
| application                          |
| +--[saffron bar]-------------------+ |  next-step callout
| | अब: नीचे का बटन दबाकर रखें…       | |
| | Now: press and hold the button…  | |
| +----------------------------------+ |
| [D-7c no-Hindi-voice notice, if any] |
| D-27 explanation line (Hindi,        |  the D-27 line, about 275 px tall,
| English)                             |  runs below the fold; scrolls
| [P2 My details] [P3 My RTIs (n)]     |  [P2][P3] row of two secondary buttons
| +-- how it works strip -----------+ |  strip, 3 numbered icon rows
| | (1) icon  (2) icon  (3) icon     | |
| +----------------------------------+ |
| Legal notice (AC-6)                  |  notices, last in the scrolling
| Privacy line (D-33 / D-40, AC-7)     |  content
+--------------------------------------+  <- fixed bottom bar starts here
|            ( saffron circle,         |  circle 160 px, label below
|           160 px, mic icon )         |  bar about 240 px, always on screen
|         दबाकर रखें और बोलें            |
|            Hold and speak            |
+--------------------------------------+
```

States after step 1 stack the same frame with the step's heading and explanation (D-36), then the current prompt (`#prompt-area`), the transcript card (`#transcript`), and, in read-back, the questions header, the Hindi draft card (`#draft`) and the editing note. The next-step line follows the transcript there (D-36 order).

**How the button stays visible (fix for the 360 × 740 problem).**
- The hold button is in the fixed bottom bar (`.bottom-bar`), not in the page flow. The ten blocks above it (top bar, tracker, heading, explanation, prompt, transcript, next-step line, notices, strip and buttons) scroll above it and can never push it off screen.
- Its 160 px circle and label occupy the bottom 240 px (y = 500 to 740). Above it, 500 px is visible.
- Above the fold in M-0 at 360 × 740, with no scrolling: top bar (48) + tracker (96) + heading (about 72) + next-step line (about 110) + gaps (4 × 16 = 64) = about 390 px, then the first lines of the D-27 line. The button is fully visible.
- The tracker is the compact form in 3.4 (one 28 px row and two 16 px text lines), not stacked blocks.
- The "how it works" strip sits **below** the D-27 line, in the scrolling area, so it is neither above the button nor above the fold. **[designer choice, requested by Siddharth; AC-54 says the strip is between the heading and the D-27 line, so AC-54 and D-36 need the one-word change "between the heading and the D-27 line" to "after the D-27 line". See N-1.]**
- The content scrolls when long. The bottom bar never scrolls away. In M-READ the draft card is reached by scrolling, which is expected.
- When a new prompt appears, the page scrolls to the top of the prompt area. **[designer choice]**

**Order of the next-step line.** D-36 puts the next-step line after the transcript. On the main screen in step 1 (M-0, M-REC, M-WORK) it goes directly under the heading instead, above the D-27 line, because the D-27 line is long and would push the instruction below the fold. **[designer choice, N-2]** On every other screen it keeps the D-36 position.

**[P2] [P3] buttons.** A row of two secondary buttons (`.btn.secondary`), after the D-27 line and before the strip, in M-0 only. Each is full half-width, minimum height 72 px. Wording: "मेरी जानकारी / My details" **[P2]** and "मेरे RTI ({n}) / My RTIs ({n})" **[P3]**. If only one ships, it takes the full width. They are not shown after the story starts, so a half-finished session is not left. **[designer choice, N-3]**

### 4.2 Fixed elements (in every S1 state)

1. **Top bar:** "Jawab" in white on `--info` (3.1), followed by the step tracker (3.4). The tracker step for each state is in 4.3.
2. **Legal notice (AC-6, D-17):**
   - Hindi: "Jawab आपका RTI आवेदन ड्राफ़्ट करता है। यह कानूनी सलाह नहीं देता।"
   - English: "Jawab drafts your RTI application. It does not give legal advice."
3. **Privacy line (AC-7, AC-79).** It depends on what ships (D-40). The line is a plain paired notice at the end of the content.
   - **Neither P2 nor P3 ships (D-33):**
     - Hindi: "Jawab कुछ भी सेव नहीं करता। आपकी आवाज़ Google (Chrome) या Wispr Flow को जाती है, ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है, और AI मोड में टेक्स्ट Anthropic को जाता है।"
     - English: "Jawab saves nothing. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic."
   - **P2 or P3 ships (D-40 template):**
     - Hindi: "Jawab {X_hi} सिर्फ़ इसी ब्राउज़र में सेव करता है, किसी सर्वर पर नहीं। आपकी आवाज़ Google (Chrome) या Wispr Flow को जाती है, ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है, और AI मोड में टेक्स्ट Anthropic को जाता है।"
     - English: "Jawab saves {X_en} only in this browser, not on any server. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic."
     - {X_hi} / {X_en} is, for P2 and P3: "आपकी जानकारी (नाम, पता, फ़ोन) और आपके पिछले RTI" / "your details (name, address, phone) and your past RTIs"; for P2 only: "आपकी जानकारी (नाम, पता, फ़ोन)" / "your details (name, address, phone)"; for P3 only: "आपके पिछले RTI" / "your past RTIs".
   - The words "saves nothing" and "कुछ भी सेव नहीं करता" appear nowhere in the app once P2 or P3 ships.
4. **No-Hindi-voice notice (D-7c).** Shown only when `speechSynthesis.getVoices()` has no voice whose language tag starts with `hi`.
   - Hindi: "इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है, सवाल स्क्रीन पर पढ़ें।"
   - English: "No Hindi voice in this browser; read the questions on screen."

   Chrome loads its voice list after page load, so the check runs once that list has loaded (the `voiceschanged` event, or a non-empty list). It does not run on the first, possibly empty, read. Once decided, the notice stays for the whole session and appears directly under the header.

   When the notice is shown, nothing is spoken: the Speaking state is skipped and the button goes straight to Ready (AC-33).

   **Voice choice (D-33).** When choosing the Hindi voice, the app prefers a `hi` voice with `localService === true`. It uses a `hi` voice with `localService === false` only if no local one exists. Nothing on screen changes with this choice.
5. **Hold button** (3.2), in the fixed bottom bar.
6. **Heading, explanation line and next-step line** for the state (D-36), with the tracker. Their wording is in 4.3A. None of it is spoken.

### 4.3 States

| State | Tracker step (AC-52) | Prompt area | Transcript card | Draft card | Button | Notes |
|---|---|---|---|---|---|---|
| **M-0 Ready (empty)** | 1 | none (the D-27 line is the explanation line); the strip and [P2] [P3] buttons show | hidden | hidden | Ready | First load and after "Start again". The line is on screen only, not spoken. |
| **M-REC Listening** (story) | 1 | none; D-27 line, strip stay | the previous transcript is cleared when the press starts | unchanged | Listening | |
| **M-WORK Working (loading)** (story) | 1 | none | his new transcript, as soon as it exists | unchanged | Working (disabled) | Covers transcription, rule-based logic and LLM calls (up to 15 s, then the rule-based fallback, AC-40). No spinner and no extra text. The button label "सोच रहा हूँ… / Working…" and the grey `--thinking` fill are the loading signal. |
| **M-SPEAK Speaking** | 2 (follow-up) or 3 (read-back) | the new prompt (text appears before speech starts) | the latest transcript stays | as in the state it belongs to | Speaking | Only with a `hi` voice. When speech ends, the state becomes M-ASK or M-READ. |
| **M-ASK Awaiting reply** | 2 | the current prompt | the latest transcript | hidden | Ready | Follow-up rounds and non-round nudges. A nudge keeps the step it interrupts. The strip and [P2] [P3] buttons are not shown. |
| **M-REC / M-WORK while answering a follow-up** | 2 | unchanged | as above | hidden | Listening, Working | |
| **M-READ Read-back** | 3 | the read-back sentences (4.4.4) | the latest transcript | the Hindi draft (with the [P2] applicant block, if saved) | Ready (after Speaking) | See 4.4.4. |
| **M-REC / M-WORK while replying in read-back** | 4, from the press until the reply is handled | unchanged | cleared on press, then the new one | unchanged | Listening, Working | After an understood correction the step goes back to 3 with the new read-back. |
| **M-MIC Mic denied (error)** | unchanged from before the press | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.1 |
| **M-I No speech input (error)** | 1 | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.2 |
| **M-WE Wispr failed, no Chrome (error)** | unchanged | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.3 |

The "success" outcome of S1 is the move to S3 after an accept phrase. AC-51 lists D-7a (M-MIC) among the screens that show the tracker; M-I and M-WE also show it, at the step stated above.

### 4.3A Headings, explanation and next-step lines for S1 (D-36, word for word)

All are shown as Hindi above English and are not spoken. The tracker text uses the D-36 step names.

| Screen state | Heading | Explanation | Next-step line |
|---|---|---|---|
| M-0, M-REC, M-WORK (step 1) | अपनी अटकी अर्ज़ी के लिए RTI बनाइए / Make an RTI for your stuck application | the D-27 line (4.4.0) | अब: नीचे का बटन दबाकर रखें और बोलें। बात पूरी होने पर छोड़ दें। / Now: press and hold the button below and speak. Release it when you finish. |
| M-SPEAK, M-ASK (step 2) | कुछ और जानकारी चाहिए / A few more details needed | RTI पूरा करने के लिए Jawab को ये बातें चाहिए। / Jawab needs these facts to complete the RTI. | अब: बटन दबाकर रखें और जवाब बोलें। / Now: press and hold the button and say your answer. |
| M-READ (steps 3 and 4) | अपना RTI जाँचिए / Check your RTI | Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है। / Jawab made this draft from what you said. | अब: सही हो तो बटन दबाकर 'ठीक है' बोलें। कुछ बदलना हो तो बटन दबाकर बताइए, जैसे 'नंबर बदलो'। / Now: if it is right, hold the button and say 'theek hai'. To change something, hold the button and say it, for example 'number badlo'. |
| M-MIC (D-7a) | the heading of the screen it interrupted | none: the D-7a error card replaces the prompt area (4.3 table; amended 29 Nov to match the build) | अब: ब्राउज़र में माइक की अनुमति दें, फिर 'फिर कोशिश करें' दबाइए। / Now: allow the microphone in your browser, then press 'Try again'. |
| M-I (D-7i) | the step 1 heading | none: the D-7i error card replaces the prompt area (4.3 table; amended 29 Nov to match the build) | अब: यह पेज Chrome में खोलें। / Now: open this page in Chrome. |
| M-WE (D-7k, no Chrome) | the heading of the screen it interrupted | the explanation of that screen | that screen's own next-step line (D-36 gives no override) |

A D-7 message never changes the screen's step (D-36). The follow-up prompt text itself (4.4.1, 4.4.2) is the "prompt" block under the explanation. In M-ASK after a non-round nudge, the follow-up heading, explanation and next-step line stay, and the nudge shows as an `--error` card in the prompt area.

**Loading and empty.** M-0 is the empty state. M-WORK is the only loading state. There is no spinner and no extra text beyond the button state, as before.

### 4.4 Prompts, word for word

All prompts go in the prompt area. Hindi is spoken when a `hi` voice exists (AC-13). Prompts with English show it underneath.

**4.4.0 Opening line (M-0; D-27).** It is the explanation line of the step 1 screen (D-36), shown under the next-step line. It is on screen only and is never spoken.
- Hindi: "अपनी अटकी हुई अर्ज़ी के बारे में बताइए: किस चीज़ के लिए आवेदन किया था, जैसे PF, पासपोर्ट, टैक्स रिफंड या पेंशन, और अब तक क्या हुआ। आवेदन नंबर और तारीख़ याद हो तो वह भी बताइए।"
- English: "Tell me about your stuck application: what you applied for, such as PF, passport, tax refund or pension, and what has happened so far. If you remember the application number and date, say those too."

It stays while he records and while the story is processed (M-REC, M-WORK). The first app prompt then moves the screen to step 2, with the follow-up heading and explanation. **[designer choice]**

**4.4.1 Follow-up rounds (rule-based mode; D-17 table).**
- `{N_hi}` / `{N_en}` is the matched row's `number_label_hi` / `number_label_en` (D-18). With no row yet, it is "आवेदन या क्लेम नंबर" / "application or claim number".
- Every follow-up prompt ends with this pair, shown as its own pair under the prompt. The app always adds it itself, in both modes and in the D-25 special rounds (D-31):
  - Hindi: "अगर याद नहीं, तो 'पता नहीं' बोलिए।"
  - English: "If you don't remember, say 'pata nahi'."

| Missing | Hindi | English |
|---|---|---|
| case | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है? | Please tell me which department or office your application is with. |
| number | कृपया बताइए, आपका {N_hi} क्या है? | Please tell me your {N_en}. |
| date | कृपया बताइए, आपने आवेदन किस तारीख़ को किया था? | Please tell me the date you applied. |
| case + number | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपका {N_hi} क्या है? | Please tell me which department or office your application is with, and your {N_en}. |
| case + date | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me which department or office your application is with, and the date you applied. |
| number + date | कृपया बताइए, आपका {N_hi} क्या है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me your {N_en}, and the date you applied. |
| case + number + date | कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, आपका {N_hi} क्या है, और आपने आवेदन किस तारीख़ को किया था? | Please tell me which department or office your application is with, your {N_en}, and the date you applied. |

**LLM mode (D-26).**
- The LLM words the follow-up and returns two fields:
  - `prompt_hi`: shown as the Hindi line and spoken;
  - `prompt_en`: shown as the English line underneath, on screen only.
- They are displayed in the same place and the same way as rule-based prompts, so the screen is identical in both modes.
- The prompt asks only for facts that are still missing (AC-14).
- `prompt_hi` and `prompt_en` do not include the "पता नहीं" line. The app adds it after them (D-31).
- If either field is missing or not valid, or `prompt_hi` has no Devanagari, that round shows and speaks the D-17 rule-based prompt (both lines) for the same missing facts.

**4.4.2 Special rounds (D-25; each counts as one round).**

The pension prompt or the two-case prompt is combined with any other missing facts into one prompt. The parts are shown in this order, each as its own Hindi/English pair, and the Hindi parts are spoken in the same order:
1. The pension prompt or the two-case prompt (below).
2. The D-17 table row for the other missing facts, other than the case:
   - "number", "date" or "number + date";
   - `{N_hi}` / `{N_en}` is always the generic "आवेदन या क्लेम नंबर" / "application or claim number", because no row is chosen yet;
   - if neither number nor date is missing, this part is left out.
3. The "पता नहीं" line: "अगर याद नहीं, तो 'पता नहीं' बोलिए।" / "If you don't remember, say 'pata nahi'."

- **Pension only (AC-17):**
  - Hindi: "कौन सी पेंशन? PF वाली (EPS) पेंशन, केंद्र सरकार की नौकरी वाली पेंशन, या NPS?"
  - English: "Which pension: PF (EPS) pension, central government service pension, or NPS?"
- **Two cases (D-7g).** {A} and {B} are `label_hi` in Hindi and `label_en` in English (D-18).
  - Hindi: "आपने दो मामले बताए: {A} और {B}। एक RTI में एक ही मामला होगा। पहले कौन सा?"
  - English: "You described two cases: {A} and {B}. One RTI covers one case. Which first?"

Example: the story says only "pension", with no number and no date. The prompt area shows three pairs, and the three Hindi lines are spoken:
- "कौन सी पेंशन? PF वाली (EPS) पेंशन, केंद्र सरकार की नौकरी वाली पेंशन, या NPS?" / "Which pension: PF (EPS) pension, central government service pension, or NPS?"
- "कृपया बताइए, आपका आवेदन या क्लेम नंबर क्या है, और आपने आवेदन किस तारीख़ को किया था?" / "Please tell me your application or claim number, and the date you applied."
- "अगर याद नहीं, तो 'पता नहीं' बोलिए।" / "If you don't remember, say 'pata nahi'."

"पता नहीं" after a special round (D-25):
- It marks as not given only the number and/or date asked in that prompt that the answer did not supply.
- It never marks the case as not given. An unresolved case is asked again in the next round.
- After three rounds without a case, the D-7d no-draft screen follows (section 5).

**4.4.3 Non-round nudges (no round used).**
- **D-7b**, empty or fewer than 2 words:
  - Hindi: "माफ़ कीजिए, सुनाई नहीं दिया। फिर से बोलिए।"
  - English: "Sorry, I didn't catch that. Please speak again."
- **D-7f**, other language:
  - Hindi: "अभी कृपया हिंदी या अंग्रेज़ी में बोलिए।"
  - English: "For now, please speak in Hindi or English."
- **D-7k**, Wispr Flow failed and Chrome is available. From then on Chrome is used until reload (D-23).
  - Hindi: "आवाज़ को टेक्स्ट में बदलने में दिक्कत हुई। कृपया फिर से बोलिए।"
  - English: "There was a problem turning your voice into text. Please speak again."

After a nudge, the prompt area shows only the nudge. **[designer choice]** The question it interrupted is not repeated, because D-17 does not say to repeat it. The round count is unchanged.

**4.4.4 Read-back (M-READ; D-17 script, D-21, D-24, D-28).**

**Spoken (Hindi only), in this order:**
1. "मैंने यह समझा: आपका मामला {label_hi} का है। यह RTI {public_authority} को जाएगा।"
2. "आपका {number_label_hi} {number} है।" (only if a number is given)
3. The date sentence, only if a date is given (D-24):
   - full date (a day is given): "आपने {date} को आवेदन किया था।";
   - month only (with or without a year), or year only: "आपने {date} में आवेदन किया था।"

   The date is written at the precision he gave (D-1).
4. "RTI में ये सवाल होंगे।"
5. "सवाल {n}:" plus each remaining D-1 Hindi question.
6. "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए।"

**On screen (D-28).** Every spoken sentence except item 5 is shown as text above the draft, word for word as spoken, each with its D-28 English line underneath. Pairs for facts that are not given are left out.

In the prompt area, top to bottom:
- "मैंने यह समझा: आपका मामला {label_hi} का है। यह RTI {public_authority} को जाएगा।" / "I understood: your case is {label_en}. This RTI will go to {public_authority}."
- "आपका {number_label_hi} {number} है।" / "Your {number_label_en} is {number}."
- The date pair, matching the D-24 Hindi form:
  - full date: "आपने {date} को आवेदन किया था।" / "You applied on {date}."
  - otherwise: "आपने {date} में आवेदन किया था।" / "You applied in {date}."
- "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए।" / "If everything is right, say 'theek hai'. If something needs changing, tell me."

Directly above the draft card:
- "RTI में ये सवाल होंगे।" / "The RTI will ask these questions."

Why the questions are not repeated: the "सवाल {n}:" list (item 5) has no separate on-screen copy, which D-28 allows. The draft card shows each remaining question word for word under the same number. With these sentences and the draft on screen, every spoken sentence is visible as text (AC-33).

The closing instruction sits in the prompt area so it stays near the top. **[designer choice, within D-28's "above the draft"]**

The **draft card** shows the full Hindi RTI text built from the D-1 Hindi template, with its line breaks. It is read-only and has no copy button here (copy is on S3). **[P2]** When details are saved, the card ends with the D-38 applicant block ("भवदीय, / आवेदक: / नाम / पता / मोबाइल"), after a blank line, and the block is not spoken (D-38).

Replies in M-READ:
- **Accept phrase (D-2):** M-WORK, then S3.
- **Understood correction:** M-WORK. Then the draft card is replaced by the updated draft, the prompt area shows the updated read-back sentences, and the script is spoken again (D-2, AC-20).
- **Removing the last question (AC-21).** The prompt area shows the refusal (as a `--warning` card, 3.3) and it is spoken. The draft is unchanged.
  - Hindi: "कम से कम एक सवाल रहना ज़रूरी है, इसलिए यह सवाल नहीं हटाया जा सकता।"
  - English: "At least one question must remain, so this question cannot be removed."
- **Not understood (D-7h, AC-22).** The prompt area shows this message and it is spoken. The draft is unchanged.
  - Hindi: "माफ़ कीजिए, समझ नहीं आया। आप नंबर, तारीख़, विभाग बदल सकते हैं या किसी सवाल को हटा सकते हैं। या 'ठीक है' बोलिए।"
  - English: "Sorry, I didn't understand. You can change the number, date or department, or remove a question. Or say 'theek hai'."
- **Second not-understood reply in a row.** The **editing note** also appears under the draft card, as plain paired text (not an error card):
  - Hindi: "RTI Online के टेक्स्ट बॉक्स में पेस्ट करने के बाद आप टेक्स्ट वहीं बदल सकते हैं।"
  - English: "You can edit the text in the RTI Online text box after pasting it."

  It stays visible for the rest of read-back. **[designer choice]**
- **Empty, other-language or Wispr-failure replies** in M-READ get the 4.4.3 nudges, and the draft stays visible.

### 4.5 Blocking states (message card, 3.3)

**4.5.1 M-MIC, microphone permission denied (D-7a, AC-31).**
- Hindi: "माइक की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में इस साइट के लिए माइक चालू करें, फिर दोबारा कोशिश करें।"
- English: "Microphone permission was denied. Allow the microphone for this site in your browser settings, then try again."
- Button (primary, inside the card): "फिर कोशिश करें" / "Try again". It requests permission again.
  - Granted: the screen returns to the state it was in before the press (M-0, M-ASK or M-READ), with the button Ready.
  - Denied again: M-MIC stays.
- The hold button is disabled, and the flow cannot continue without the microphone. The next-step line is the D-36 D-7a override (4.3A). The tracker keeps the step it was on.

**4.5.2 M-I, no speech recognition and no Wispr Flow key (D-7i, AC-9).** Shown on load. The text is three lines, exactly:
```
Speech to text: key not set.
इस ब्राउज़र में आवाज़ पहचानने की सुविधा नहीं है, Chrome में खोलें।
This browser cannot recognise speech; open it in Chrome.
```
- Shown in an `--error` card (3.3). Line 1 and line 2 use `--fs-body`, line 3 uses `--fs-small`, all in `--error`. The next-step line is the D-36 D-7i override (4.3A).
- There is no action button, because D-7i specifies none. The hold button is disabled.
- This is the only place "key not set" ever appears (D-15).

**4.5.3 M-WE, Wispr Flow failed and no Chrome recognition (D-7k).**
- Hindi: "आवाज़ को टेक्स्ट में नहीं बदला जा सका, और इस ब्राउज़र में दूसरा तरीका नहीं है। 'फिर कोशिश करें' दबाइए।"
- English: "Your voice could not be turned into text, and this browser has no other way to do it. Press 'Try again'."
- Button (primary, inside the card): "फिर कोशिश करें" / "Try again". It closes the card and returns to the previous state with the button Ready. The next hold records through Wispr Flow again, the only engine available. **[designer choice]**
- The hold button is disabled while the card shows.

---

## 5. S2, the no-draft screen

**Purpose.** End the attempt without a draft when the case is a state matter or not covered, so no authority is invented (D-7d, D-7e).

**Layout.** This is the same frame as S1 (3.4): top bar, tracker at **step 2** (AC-52), heading, explanation line, [D-7c notice], the list for D-7d, next-step line and notices. The fixed bottom bar holds **"Start again"** in place of the hold button. Reused: `.bottom-bar`, `.btn.primary`, `.case-list` in styles.css.

```
+--------------------------------------+
| Jawab                      [navy bar]|
| [✓][2][3][4][5][6]                   |  tracker, step 2 current
|  चरण 2 / 6: सवालों के जवाब            |
|  Step 2 of 6: Answer questions       |
| यह RTI अभी नहीं बन सकता                |  heading
| This RTI cannot be made yet          |
| [D-7c notice, if applicable]         |
| +--[error card]--------------------+ |  the D-7d or D-7e message, Hindi
| | D-7d or D-7e message             | |  above English, in --error
| +----------------------------------+ |
| [D-7d only: list of 8 cases]         |  white rows, label_hi 18 px,
|  पीएफ / ईपीएस पेंशन                   |  label_en 16 px muted
|  PF / EPS pension                    |
| +--[saffron bar]-------------------+ |  next-step line
| | अब: 'फिर से शुरू करें' दबाइए।      | |
| | Now: press 'Start again'.        | |
| +----------------------------------+ |
| Legal notice, privacy line           |
+--------------------------------------+
| [ फिर से शुरू करें / Start again ]    |  primary button, saffron fill
+--------------------------------------+
```

- **Heading, next-step line (D-36 "No draft" row):** "यह RTI अभी नहीं बन सकता / This RTI cannot be made yet" and "अब: 'फिर से शुरू करें' दबाइए। / Now: press 'Start again'."
- **Explanation line:** the D-7d or D-7e message below. It is the message card, so it is not repeated as a separate line. **[designer choice]**
- The message is a D-7 message, so it is an `--error` card (3.3). The step-2 tracker is shown for both D-7d and D-7e (D-36).

**Variant D-7e, state matter (AC-35).** Shown and spoken:
- Hindi: "यह राज्य सरकार का मामला लगता है। Jawab अभी केवल केंद्र सरकार के विभागों के लिए RTI बनाता है, और RTI Online पर राज्य के आवेदन वापस कर दिए जाते हैं।"
- English: "This looks like a state government matter. Jawab drafts RTIs for central bodies only, and RTI Online returns state applications."

**Variant D-7d, no match after three rounds (AC-34).** Shown and spoken:
- Hindi: "माफ़ कीजिए, यह मामला अभी Jawab में नहीं है। Jawab अभी इन आठ मामलों के लिए RTI बनाता है: पीएफ / ईपीएस पेंशन, पासपोर्ट, इनकम टैक्स रिफंड, केंद्र सरकार की पेंशन, एनपीएस (राष्ट्रीय पेंशन प्रणाली), ईएसआई, आधार, डाकघर।"
- English: "Sorry, Jawab does not handle this case yet. Jawab drafts RTIs for these eight cases: PF / EPS pension, Passport, Income tax refund, Central government pension, NPS (National Pension System), ESI, Aadhaar, Post office."

Below it, the eight cases are also shown as a list, one per case, with `label_hi` (`--fs-body`) above `label_en` (`--fs-small`, muted), in D-18 order:

| label_hi | label_en |
|---|---|
| पीएफ / ईपीएस पेंशन | PF / EPS pension |
| पासपोर्ट | Passport |
| इनकम टैक्स रिफंड | Income tax refund |
| केंद्र सरकार की पेंशन | Central government pension |
| एनपीएस (राष्ट्रीय पेंशन प्रणाली) | NPS (National Pension System) |
| ईएसआई | ESI |
| आधार | Aadhaar |
| डाकघर | Post office |

**Action.** "फिर से शुरू करें" / "Start again" clears all facts, transcripts and any draft, and goes to S1 M-0 (D-22). It does not delete saved details or My RTIs (D-40). Speech recognition does not switch back to Wispr Flow (D-23).

**States.**
- This screen has one state (the message). Empty and loading do not apply; success is the return to M-0.
- While the message is spoken, "Start again" stays enabled. Pressing it cancels the speech. **[designer choice]**

---

## 6. S3, the output screen

**Purpose.** Give him everything he needs to file: the ready-to-file status, both RTI texts with copy buttons, where it goes, the fee, the filing steps and the reminder (spec §3.1 steps 5 and 6). It is reached only by an accept phrase at read-back. There is no voice on this screen and no hold button.

### 6.1 Layout (top to bottom, one scrolling column)

```
+--------------------------------------+
| Jawab                      [navy bar]|
| [✓][✓][✓][✓][5][6]                   |  tracker: step 5 (step 6 after .ics)
|  चरण 5 / 6: कॉपी और फ़ाइल              |
|  Step 5 of 6: Copy and file          |
| आपका RTI ड्राफ़्ट / Your RTI draft      |  heading, explanation, next-step
| explanation line                     |  line (D-36), see 6.2 item 0
| [next-step callout]                  |
| [P3 save-failure message, if any]    |
| [P2 "Saved" banner, if just saved]   |
|                                      |
| फ़ाइल करने के लिए तैयार: हाँ            |  status: Hindi --fs-heading,
| Ready to file: Yes                   |  English --fs-prompt; green (Yes)
|                                      |  or amber warning card (No)
| [failed checks, only if No]          |
| [Not given block, only if any]       |
| +-- सारांश / Summary (D-37) --------+ |  summary card, 5 rows, 6.2 item 2A
| [P2 Add my details button, if none]  |
|                                      |
| +----------------------------------+ |
| | Hindi RTI text (D-1)             | |  card, --fs-body, line breaks kept,
| | ...                              | |  read-only, selectable
| +----------------------------------+ |
| [ हिंदी टेक्स्ट कॉपी करें / Copy Hindi text ]  |  primary
| (copy feedback line)                 |
|                                      |
| +----------------------------------+ |
| | English RTI text (D-1)           | |
| +----------------------------------+ |
| [ अंग्रेज़ी टेक्स्ट कॉपी करें / Copy English text ] |  primary
| (copy feedback line)                 |
|                                      |
| मंत्रालय/विभाग / Ministry/Department   |  label pair
| {ministry_department}                |  value, --fs-body, --text, weight 600
| लोक प्राधिकरण / Public Authority       |
| {public_authority}                   |
|                                      |
| फ़ीस: ₹10 / Fee: Rs 10                 |
| BPL line (Hindi / English)           |
|                                      |
| 1. Hindi step / English step         |  numbered filing steps
| ... 7.                               |
|                                      |
| File-today line (Hindi / English)    |
| [ 30 दिन का रिमाइंडर डाउनलोड करें /     |  primary
|   Download 30-day reminder (.ics) ]  |
|                                      |
| Legal notice (AC-6)                  |
|                                      |
| [ फिर से शुरू करें / Start again ]     |  secondary: accent outline, accent text
+--------------------------------------+
```

Blocks are separated by 24 px on this screen (the page is long), 16 px inside groups. The only headings are the D-36 screen heading and the D-37 "सारांश / Summary" card title; the copy-button labels name the two texts. **[designer choice]**

The tracker and the three lines are the D-36 "Output, step 5" and "Output, step 6" rows. The tracker is step 5 when the screen opens. When the .ics button is pressed, the tracker becomes step 6 with all six segments done, and only the next-step line changes (D-36). This screen has no hold button and no bottom bar.

### 6.2 Elements, word for word

0. **Heading, explanation and next-step line (D-36).** Word for word, Hindi above English, not spoken:
   - Heading: "आपका RTI ड्राफ़्ट / Your RTI draft".
   - Explanation: "नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं। / Below are the RTI text, where it goes and the steps to file it."
   - Next-step line at step 5: "अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें। / Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder."
   - Next-step line at step 6 (after the .ics button is pressed): "हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं। / Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder."
1. **Ready-to-file status (D-6, D-19, AC-29).**
   - All five checks pass: "फ़ाइल करने के लिए तैयार: हाँ" above "Ready to file: Yes", in `--success` (green), with a tick before the Hindi line.
   - Any check fails: "फ़ाइल करने के लिए तैयार: नहीं" above "Ready to file: No", in a `--warning` card (D-35), with a "!" before the Hindi line. Each failed check is listed below it inside the card, one pair per line, Hindi above English, in `--warning` text (D-17):
     1. "एक मामला चुना गया" / "One case selected"
     2. "आपने ड्राफ़्ट स्वीकार किया" / "You accepted the draft"
     3. "टेक्स्ट में कोई खाली जगह नहीं" / "No blanks left in the text"
     4. "3000 अक्षरों के भीतर" / "Within 3000 characters"
     5. "कम से कम एक सवाल" / "At least one question"

     The copy buttons stay enabled either way (D-6).
2. **Not given (D-6, D-17, AC-15, AC-16).** Shown only when the number or the date (or the department) was not given. It is a `--warning` card (D-35).
   - D-17 writes this as "नहीं बताया गया / Not given: {missing facts}". Following the Hindi-over-English rule, it is shown as two lines, with a colon added after the Hindi words **[designer choice]**:
     - Hindi line: "नहीं बताया गया: {facts in Hindi}"
     - English line: "Not given: {facts in English}"
   - The facts are joined with ", " in the order department, number, date. Fact names: "विभाग" / "department"; "{number_label_hi}" / "{number_label_en}"; "आवेदन की तारीख़" / "date applied".
   - Underneath:
     - Hindi: "अगर आपके पास यह जानकारी है, तो सबमिट करने से पहले इसे RTI Online के टेक्स्ट बॉक्स में जोड़ दें।"
     - English: "If you have this information, add it in the RTI Online text box before submitting."
   - Example (PF, no number):
     - "नहीं बताया गया: क्लेम आईडी"
     - "Not given: claim ID"
2A. **Summary card (D-37, AC-55).** A `.card` placed above the RTI texts. Title row: "सारांश / Summary" (Hindi `--fs-body` 700 in `--info`, English `--fs-small` muted). Five rows, each with its label pair (Hindi `--fs-body`, English `--fs-small` muted) and its value below in `--fs-body`, weight 600, `--text`, separated by 1 px #E5E7EB lines:

   | Row | Label | Value |
   |---|---|---|
   | 1 | "मामला / Case" | `label_hi` above `label_en` |
   | 2 | "कहाँ जाएगा / Goes to" | `public_authority`, then `ministry_department` (English only, as in AC-26) |
   | 3 | "{number_label_hi} / {number_label_en}" | the number, or "नहीं बताया गया / Not given" |
   | 4 | "आवेदन की तारीख़ / Date applied" | the date as it appears in the Hindi text, then as it appears in the English text, or "नहीं बताया गया / Not given" |
   | 5 | "फ़ीस / Fee" | "₹10 / Rs 10" |

   - "नहीं बताया गया / Not given" in a row is shown as a `--warning` chip (fill #FEF3C7, text #92400E) so it differs by shape and wording as well as colour.
   - The values are the same values used in the RTI texts. The card sits beside, and does not replace, the "Not given", where-it-goes, fee and steps items below (D-37). **[the repeat of authority and fee is required by D-37]**
2B. **[P2] Add my details button.** Shown only when no details are saved: "अपनी जानकारी RTI में जोड़ें" / "Add my details to the RTI", a secondary button below the summary card. It opens S4 (section 6A). After Save the app returns here, both texts are rebuilt, the checks re-run, and the button is gone.
2C. **[P3] Save-failure message.** If saving to My RTIs fails, an `--error` card under the next-step line says "इस RTI को 'मेरे RTI' में सेव नहीं किया जा सका। / This RTI could not be saved to My RTIs." The flow continues.
3. **Hindi RTI text.** The full text from the D-1 Hindi template, in a card (with the [P2] applicant block if saved).
4. **Copy Hindi button.** "हिंदी टेक्स्ट कॉपी करें" / "Copy Hindi text". It copies exactly the Hindi text (AC-23).
5. **English RTI text.** The full text from the D-1 English template, in a card.
6. **Copy English button.** "अंग्रेज़ी टेक्स्ट कॉपी करें" / "Copy English text". It copies exactly the English text.
7. **Where it goes (AC-26).** The labels reuse the D-17 step-3 terms, "मंत्रालय/विभाग" / "Ministry/Department" and "लोक प्राधिकरण" / "Public Authority" **[designer choice: D-17 gives no separate labels, so its own portal terms are reused]**. The values are the selected row's `ministry_department` and `public_authority`, exactly as in D-5, in English only.
8. **Fee (D-19, AC-27).**
   - "फ़ीस: ₹10" above "Fee: Rs 10".
   - BPL line: Hindi "BPL कार्ड वालों को कोई फ़ीस नहीं देनी होती; RTI Online पर BPL टिक करें और BPL कार्ड या प्रमाणपत्र अपलोड करें।" above English "BPL card holders pay no fee; tick BPL on RTI Online and upload the BPL card or certificate."
9. **Filing steps (AC-28, D-17).** An ordered list numbered 1 to 7. Each item has its Hindi line above its English line. `{ministry_department}` and `{public_authority}` are the selected row's values.
   1. rtionline.gov.in खोलें और "Submit Request" चुनें। / Open rtionline.gov.in and choose "Submit Request".
   2. दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें। / Read the guidelines, tick the box to accept them, and continue.
   3. मंत्रालय/विभाग "{ministry_department}" चुनें, फिर लोक प्राधिकरण "{public_authority}" चुनें। / Choose the Ministry/Department "{ministry_department}", then the Public Authority "{public_authority}".
   4. अपना नाम, पता, ईमेल आईडी और मोबाइल नंबर भरें। / Enter your personal details: name, address, email ID and mobile number.
   5. कॉपी किया हुआ RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। / Paste the copied RTI text into the request text box.
   6. ₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें। / Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.
   7. सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है। / Submit, and note the registration number shown. Confirmation also comes by email and SMS.

   "rtionline.gov.in" is plain text, not a link, since D-17 does not ask for a link. **[designer choice]**
10. **File-today line (D-3, D-17).**
    - Hindi: "यह RTI आज ही RTI Online पर फ़ाइल करें। रिमाइंडर आज से 30 दिन बाद का है।"
    - English: "File this RTI on RTI Online today. The reminder is set for 30 days from today."
11. **Reminder button (D-3, D-17, AC-30).** The label is "30 दिन का रिमाइंडर डाउनलोड करें" / "Download 30-day reminder (.ics)". Pressing it moves the tracker to step 6 (all six done) and swaps the next-step line (item 0). It downloads the .ics file built on the download date. The event structure follows architecture.md §9.4, and its text is D-29, word for word:
    - `{public_authority}` and `{ministry_department}` are the selected row's D-5 values.
    - `{day0}` is the download date in Asia/Kolkata, written DD-MM-YYYY.
    - The VALARM DESCRIPTION repeats the SUMMARY.

    SUMMARY:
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
12. **Legal notice (AC-6).** The same pair as 4.2 item 2.
13. **Start again (D-22, D-40).** "फिर से शुरू करें" / "Start again", a secondary button. It clears the session and goes to S1 M-0. It does not delete saved details or My RTIs. It does not switch back to Wispr Flow (D-23).

### 6.3 States

| State | What shows |
|---|---|
| Empty | None. S3 is only reached with a draft. |
| Loading | None. S3 renders at once from data already in the page. The .ics is generated on press. |
| Success: ready | Status "Yes" in `--success`. Optional Not given card. Summary card shows. |
| Ready = No (warning) | Status "No" in a `--warning` card with the failed checks listed. Everything else is unchanged and enabled. |
| Copy success | The line under the pressed button shows "कॉपी हो गया" / "Copied" in `--success` for 2 s, then clears. **[designer choice: duration]** The button label does not change. |
| Copy failure | The line under the pressed button shows "कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें।" / "Copy failed. Select the text and copy it yourself." in `--error`. It stays until the next press. The text card stays selectable so he can copy by hand. |
| .ics download | The browser's own download behaviour. There is no extra message, because D-17 gives none. The tracker moves to step 6, all six done, and the next-step line changes (item 0). |
| [P3] Save failure | The `--error` card in 6.2 item 2C shows. Nothing else changes. |
| [P2] Just saved details | A `--success` banner (fill `--success`, white text, 4 px radius 16 card) at the top of the content shows "सेव हो गया / Saved". It stays until "Start again". **[designer choice, N-6]** |

---

## 6A. S4, the my details screen (PRIORITY 2, D-38)

*Delete this whole section, and every [P2] element elsewhere, if priority 2 is dropped (D-34).*

**Purpose.** Let him speak his name, address and mobile number once, check them, and save them in this browser, so they are added to the end of both RTI texts. It is outside the six-step flow and has no step tracker (D-36, D-38, AC-61).

**Reached from.** The "मेरी जानकारी / My details" button on S1 (M-0), and the "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" button on S3.

**Frame.** Top bar; heading "मेरी जानकारी / My details" (Hindi `--fs-heading` in `--info`, English `--fs-body` muted); the explanation card (below); the next-step line; the content for the state; "वापस / Back". In the capture states the fixed bottom bar with the hold button (3.2) is shown. Reused: `.card`, `.pair`, `.btn`, `.bottom-bar`, `.hold`, `#transcript`, `#message-card` styles from styles.css.

**Explanation card (D-38, AC-81a), word for word, always shown:**
- Hindi: "यह जानकारी आपके RTI के अंत में जुड़ेगी। यह सिर्फ़ इसी ब्राउज़र में सेव होगी। ब्राउज़र का डेटा साफ़ करने पर यह मिट जाएगी।"
- English: "These details are added at the end of your RTI. They are saved only in this browser. Clearing this browser's data deletes them."

**Next-step line (D-38), shown in the capture states:**
- Hindi: "अब: बटन दबाकर रखें और बोलें, या 'छोड़ें' दबाइए।"
- English: "Now: hold the button and speak, or press 'Skip'."

```
Capture state (name)                     Review state
+------------------------------------+   +------------------------------------+
| Jawab                    [navy bar]|   | Jawab                    [navy bar]|
| मेरी जानकारी / My details          |   | मेरी जानकारी / My details          |
| [explanation card, navy left bar]  |   | [explanation card]                 |
| [next-step callout]                |   | [Saved banner, after Save]         |
| अपना पूरा नाम बोलिए।                |   | +-- card ----------------------+  |
| Say your full name.                |   | | नाम / Name                    |  |
| +-- transcript card -------------+ |   | | Ramesh Kumar   [फिर से बोलें] |  |
| | "what he said"                 | |   | | पता / Address                 |  |
| +--------------------------------+ |   | | नहीं दिया / Skipped  [..]      |  |
| [error card, if any]               |   | | मोबाइल / Mobile               |  |
| [ छोड़ें / Skip ]  secondary       |   | | 9876543210      [..]          |  |
| [ वापस / Back ]    secondary       |   | +-------------------------------+  |
+------------------------------------+   | [ सेव करें / Save ]  primary       |
| (hold button, bottom bar)          |   | [Delete my details], if saved      |
+------------------------------------+   | [P3 past-RTIs note, if saved]      |
                                         | [ वापस / Back ]                    |
                                         +------------------------------------+
                                         (no bottom bar in review)
```

### 6A.1 Capture states

Each prompt is shown as the current prompt (Hindi `--fs-prompt`, English `--fs-small` muted) and spoken in Hindi. The three prompts, in this order (D-38):
1. "अपना पूरा नाम बोलिए।" / "Say your full name."
2. "अपना पूरा पता बोलिए, पिन कोड के साथ।" / "Say your full address, with PIN code."
3. "अपना 10 अंकों का मोबाइल नंबर बोलिए।" / "Say your 10-digit mobile number."

| State | Prompt | Transcript card | Message | Hold button |
|---|---|---|---|---|
| **Ready (empty)** | the current field's prompt | hidden | none | Ready |
| **Listening** | unchanged | the previous transcript is cleared | none | Listening |
| **Working (loading)** | unchanged | his new transcript, as soon as it exists | none | Working (disabled) |
| **Speaking** | the prompt (shown before it is spoken) | the latest transcript | none | Speaking |
| **Error: empty or too short** | the same field's prompt again | the transcript | D-7b `--error` card (also spoken): "माफ़ कीजिए, सुनाई नहीं दिया। फिर से बोलिए।" / "Sorry, I didn't catch that. Please speak again." | Ready |
| **Error: other language** | the same prompt | the transcript | D-7f `--error` card: "अभी कृपया हिंदी या अंग्रेज़ी में बोलिए।" / "For now, please speak in Hindi or English." | Ready |
| **Error: mobile not 10 digits** | the mobile prompt | the transcript | `--error` card (also spoken): "मोबाइल नंबर में 10 अंक नहीं मिले। एक-एक अंक साफ़ बोलिए।" / "The mobile number did not have 10 digits. Say each digit clearly." | Ready |
| **Error: Wispr failed, mic denied, no speech input** | as S1 | as S1 | the same D-7k, D-7a and D-7i cards as 4.4.3 and 4.5, with their next-step overrides (4.3A) | as S1 |
| **Success (field accepted)** | the next field's prompt; after the third field (or after a single "Speak again" field), the review | kept visible until the next press starts (AC-62, D-38: each transcript is shown; amended 29 Nov, review B2) | none | Ready |

- There is no limit on retries.
- "छोड़ें / Skip" (a `.btn.secondary`, in the content below the transcript) skips the current field. A D-7l phrase also skips it. A skipped field shows "नहीं दिया / Skipped" in review.
- The page scrolls to the prompt when the field changes. **[same designer choice as S1]**
- With no Hindi voice (D-7c), the notice shows under the heading and nothing is spoken, as in S1.
- Each transcript is shown on screen. The saved name, address and mobile are never spoken (D-38): only the prompts above and the error messages are spoken.

### 6A.2 Review state

No bottom bar and no hold button. The review is not spoken. There is no next-step line in this state, because D-38 gives only the capture wording. **[designer choice, N-4]**

- **Last transcript.** The transcript card from the last capture stays visible above the fields card, so a mobile or single "Speak again" answer is still shown (AC-62). It is cleared on Skip, Delete or the next press. (Amended 29 Nov, review B2.)

- **Fields card.** Three rows. Each has the label pair ("नाम / Name", "पता / Address", "मोबाइल / Mobile", Hindi `--fs-body`, English `--fs-small` muted), then the saved or captured value (`--fs-body`, `--text`, weight 600, selectable) or "नहीं दिया / Skipped" (`--text-muted`), then a compact secondary button "फिर से बोलें / Speak again" (full width in the card, minimum height 64 px). It opens capture for that one field and returns to review afterwards. Values are shown exactly as captured (D-38, no transliteration).
- **"सेव करें / Save"** (`.btn.primary`, 72 px). It needs at least one field; with all three skipped it is shown disabled (`--disabled` fill, `--text-muted` text). No message is shown for this. **[designer choice, N-7]**
- **"मेरी जानकारी मिटाएँ / Delete my details"** (`.btn.secondary`), shown only when details are saved.
- **"वापस / Back"** (`.btn.secondary`) leaves without saving.
- **[P3] Past-RTIs note**, shown only when details are saved: "पिछले RTI में लिखी जानकारी इससे नहीं मिटेगी; उन्हें 'मेरे RTI' में मिटाएँ। / Details already in past RTIs are not removed; delete those in My RTIs." (AC-70). A plain pair under the Delete button.

| Review state | What shows |
|---|---|
| **Empty** (opened with saved details cleared, or after deleting) | All three rows "नहीं दिया / Skipped"; Save disabled; no Delete button; no past-RTIs note. |
| **Filled, unsaved** (after capture) | Captured values and "नहीं दिया / Skipped" for skipped fields; Save enabled. |
| **Saved (success)** | `--success` banner "सेव हो गया / Saved" above the fields card. When entered from S3, the app returns to S3 at once and the banner shows there (6.3). |
| **Error: storage failure (D-38, AC-71)** | `--error` card under Save: "इस ब्राउज़र में सेव नहीं हो सका। यह सिर्फ़ अभी के लिए इस्तेमाल होगा। / Could not save in this browser. It will be used for this visit only." The details are used until the page is reloaded, and the flow continues. The "Saved" banner is not shown. |
| **Delete, first press** | The button label changes to "पक्का मिटाएँ? / Confirm delete" in `--warning` style (fill #FEF3C7, text #92400E, 2 px #92400E border). It returns to "मेरी जानकारी मिटाएँ / Delete my details" if he presses Speak again, Save or Back instead. |
| **Delete, second press** | The details are removed from `localStorage`. The screen shows the Empty review state. There is no extra message, because D-38 gives none. |

**Where each button leads.**
- Skip: next field (or the review after the third).
- Speak again: capture of that field, then review.
- Save: stays on review with "Saved" (from S1), or returns to S3 (from S3, D-38).
- Back: to S1 (M-0) if he came from S1, or to S3 if he came from S3. S3 is shown as it was, without the new details.

---

## 6B. S5 and S6, My RTIs (PRIORITY 3, D-39)

*Delete this whole section, and every [P3] element elsewhere, if priority 3 is dropped first (D-34).*

### 6B.1 S5, the My RTIs list

**Purpose.** Show the RTIs drafted in this browser, with their dates and the day-30 appeal date, and let him open or delete them. It has no step tracker.

**Reached from.** The "मेरे RTI ({n}) / My RTIs ({n})" button on S1 (M-0).

**Layout.** Top bar; heading "मेरे RTI / My RTIs" (same style as 6A); the browser-only line (AC-81b); the list; "सब मिटाएँ / Delete all"; "वापस / Back".

```
+------------------------------------+
| Jawab                    [navy bar]|
| मेरे RTI / My RTIs                 |
| [browser-only line, navy left bar] |
| +-- row (tap) --------------------+|
| | 28-11-2026 · पासपोर्ट / Passport||  line 1: --fs-body, 700
| | Regional Passport Office, ...   ||  line 2: public_authority, --fs-small
| | अपील रिमाइंडर / Appeal reminder: ||  line 3: --fs-small, date in 700
| |  28-12-2026                     ||
| +---------------------------------+|
| (more rows, newest first)          |
| [ सब मिटाएँ / Delete all ]         |  secondary
| [ वापस / Back ]                    |  secondary
+------------------------------------+
```

**Browser-only line (D-39, AC-81b), word for word:**
- Hindi: "ये RTI सिर्फ़ इसी ब्राउज़र में सेव हैं। ब्राउज़र का डेटा साफ़ करने पर ये मिट जाएँगे।"
- English: "These RTIs are saved only in this browser. Clearing this browser's data deletes them."

**Row (D-39, AC-73).** A full-width tappable `.card`, minimum height 72 px, with a 4 px `--primary` left bar so it reads as tappable:
1. "{DD-MM-YYYY} · {label_hi} / {label_en}" (the created date, Asia/Kolkata);
2. `public_authority`;
3. "अपील रिमाइंडर / Appeal reminder: {DD-MM-YYYY}", the created date plus 30 days (Asia/Kolkata).

Rows are newest first. Tapping a row opens S6.

| State | What shows |
|---|---|
| **Empty** | The browser-only line, then a `.card` with "अभी कोई RTI सेव नहीं है। / No saved RTIs yet." "सब मिटाएँ" is hidden. "वापस" shows. |
| **Loading** | None. The list renders at once from `localStorage`. |
| **Filled** | The rows, "सब मिटाएँ / Delete all", "वापस / Back". |
| **Delete all, first press** | "सब मिटाएँ / Delete all" changes to "पक्का मिटाएँ? / Confirm delete", in `--warning` style as in 6A.2. It reverts if he taps a row or Back. |
| **Delete all, second press** | All entries are removed; the Empty state shows. The button on S1 then reads "मेरे RTI (0) / My RTIs (0)". |
| **Error** | None defined by D-39 for reading. If `localStorage` cannot be read, the list is shown as Empty. **[designer choice, N-8]** |

"वापस / Back" leads to S1 (M-0).

### 6B.2 S6, the My RTI entry

**Purpose.** Show one saved RTI so he can copy it again or delete it. There is no editing and no .ics here (D-39). It has no step tracker.

**Layout.** Top bar; the row's three lines (D-39) in a non-tappable `.card` (same as the list row, without the left bar); the saved Hindi text in a `.card.text` with "हिंदी टेक्स्ट कॉपी करें / Copy Hindi text" and its feedback line; the saved English text in a `.card.text` with "अंग्रेज़ी टेक्स्ट कॉपी करें / Copy English text" and its feedback line; "यह RTI मिटाएँ / Delete this RTI"; "वापस / Back". The two copy blocks are the S3 `.group`, `.btn.primary` and `.copy-msg` components, and the copy buttons copy exactly the saved text (AC-74). There is no heading, because D-39 gives none; the three lines head the screen. **[designer choice, N-9]**

| State | What shows |
|---|---|
| **Default** | As above. |
| **Copy success** | "कॉपी हो गया / Copied" under the button in `--success` for 2 s (same as S3). |
| **Copy failure** | "कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें। / Copy failed. Select the text and copy it yourself." in `--error` until the next press (same as S3). |
| **Delete, first press** | "यह RTI मिटाएँ / Delete this RTI" changes to "पक्का मिटाएँ? / Confirm delete" in `--warning` style. It reverts if he presses a copy button or Back. |
| **Delete, second press** | The entry is removed and the app goes to S5, which then shows the remaining rows or the Empty state. |

"वापस / Back" leads to S5.

---

## 7. Behaviour notes for the developer and QA

- **Transcripts.** Every transcript is shown in the transcript card (D-7b, AC-10). Only the latest one is visible. It is cleared when the next press starts.
- **Prompt text.** Prompt text always appears before or as speech starts. With no `hi` voice, nothing is spoken and no non-Hindi voice is used (AC-33).
- **Button while working.** While waiting on the server or the LLM, the button is disabled and nothing else is shown. After 15 s the rule-based fallback finishes the step silently (AC-40, D-15).
- **When the date counts as given.** This decides whether the date is asked in a follow-up, appears in the read-back, or is listed under "Not given".
  - A date counts only if it has a month or a year. A bare day, such as "12 tareekh ko", is ignored and the date stays missing (D-30, both modes).
  - In no-key mode, a date in the story, or in an answer to a round that did not ask for the date, counts only under the D-32 "applied" cue rule.
  - In an answer to a round that asked for the date, the first date counts.
- **AC-12 example.** For "Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi", "March" has no applied cue and is followed by "se", so the date stays missing (D-32). The first prompt is the "number + date" row with N = "क्लेम आईडी" / "claim ID":
  - Hindi: "कृपया बताइए, आपका क्लेम आईडी क्या है, और आपने आवेदन किस तारीख़ को किया था?"
  - English: "Please tell me your claim ID, and the date you applied."

  Each is followed by the "pata nahi" line.
- **Small screens.** At 360 px every screen fits with no sideways scroll. Every tappable element is at least 48 × 48 px: the hold button is 160 px, rectangular buttons are at least 72 px tall and full width (64 px for the "Speak again" buttons inside the review card), and list rows are at least 72 px tall. On a 360 × 740 screen the hold button is fully visible without scrolling in every S1 and S4 capture state, because it is in the fixed bottom bar (3.2, 4.1). This also holds for the priority 2 capture screen. AC-58 (no sideways scroll at 360 px) applies to S4, S5 and S6 too.

---

## 8. Designer choices (not dictated by D-1 to D-33)

These are interaction and presentation details chosen within D-16 where no decision exists. Any of them can be overturned.

1. **Visual values.** Colour values are now D-35's, not mine. Type, spacing and shape values in section 3 are still mine (authorised by the coordinator).
2. **Type mapping.** Four sizes (24, 20, 18, 16, D-35 "at most four"). In a paired string the English line is one size below its Hindi line and never below 16 px. This replaces the old 22/18 mapping, which the 28 Nov change released (D-34).
3. **First press.** On the first press, if the browser shows its microphone permission prompt, that press records nothing. After allowing, he holds again.
4. **Release.** Releasing anywhere stops recording. Sliding off the circle does not.
5. **Disabled label.** The disabled hold button reuses the ready label. The reason is in the message card.
6. **Nudges.** After a nudge (D-7b, D-7f, D-7k), the interrupted question is not repeated.
7. **Read-back on screen (within D-28).**
   - The fact sentences and the closing instruction go in the prompt area, and "RTI में ये सवाल होंगे।" / "The RTI will ask these questions." sits directly above the draft card.
   - The spoken "सवाल {n}:" list is not duplicated, as D-28 allows.
8. **Editing note.** The D-7h editing note stays for the rest of read-back once shown.
9. **Not given.** "Not given" is split into a Hindi line and an English line, with a colon added after "नहीं बताया गया".
10. **Output labels.** The output screen has no section headings. The where-it-goes labels reuse the D-17 step-3 portal terms.
11. **Copy feedback.** "Copied" shows for 2 s. The copy-failure message stays until the next press.
12. **Start again on S2.** It cancels any speech in progress.
13. **M-WE retry.** "Try again" in M-WE returns to Ready, and the next hold uses Wispr Flow again.
14. **Scrolling.** The page scrolls to the prompt when a new prompt appears.
15. **Reduced motion.** The pulse ring is static under `prefers-reduced-motion`.
16. **Plain text URL.** "rtionline.gov.in" in the filing steps is plain text, not a link.
17. **Opening line timing.** The D-27 opening line stays through M-REC and M-WORK for the story, and the first app prompt replaces it.

---

## 9. Open items

None blocking. The four earlier items were resolved by D-24 (read-back date wording), D-25 (pension and two-case prompts), D-26 (English line for LLM prompts) and D-27 (opening line). The read-back on-screen text follows D-28. The 28 Nov change leaves the points in "Design choices made overnight" below, for the coordinator to confirm.

---

## 10. Design choices made overnight (28 Nov change)

Siddharth was away, so these were chosen without asking. Each is easy to reverse. No new user-facing string was invented: every string comes from D-35 to D-40 or from the existing design.

- **N-1. "How it works" strip position.** It sits after the D-27 line, in the scrolling area, not between the heading and the D-27 line. Siddharth asked for it below the button or collapsible; there is no collapse label in D-36 and I could not invent one. AC-54 and D-36 say "between the heading and the D-27 line" and need that wording changed. The strip shows only in step 1 states.
- **N-2. Next-step line on the main screen, step 1.** It is under the heading, above the D-27 line, because the D-27 line is about 275 px tall and would push the instruction below the fold. Other screens keep the D-36 order (after the transcript).
- **N-3. My details and My RTIs buttons.** They show only in M-0 (not mid-session), as a row of two secondary buttons after the D-27 line.
- **N-4. Details review has no next-step line.** D-38 gives the line only for capture; none is shown in review, so as not to invent wording.
- **N-5. Back on the details screen.** D-38 has no exit string. I reuse "वापस / Back" from D-39. If priority 3 is dropped, the cut rule says no P3 wording may appear, so the PM must either allow this one string or add a D-38 exit string.
- **N-6. "Saved" after Save from the output screen.** D-38 says the app returns to the output screen. A green "सेव हो गया / Saved" banner shows there until "Start again".
- **N-7. Save with all fields skipped.** The Save button is shown disabled, with no message.
- **N-8. My RTIs read failure.** Shown as the empty list, with no message.
- **N-9. My RTI entry has no heading.** The three row lines head the screen.
- **N-10. Fixed bottom bar, 160 px button.** The hold button and its label are in a fixed 240 px bar, so it is on screen at 360 × 740 whatever the content. This is also why the tracker is a one-row, 96 px form.
- **N-11. Colours for messages.** All D-7 messages, including the conversational nudges, are `--error` cards (AC-56). The AC-21 refusal is a `--warning` card. "Ready to file: No", failed checks and "Not given" use `--warning`.
- **N-12. Type sizes.** Changed to 24, 20, 18 and 16 px (D-35 allows four) so the main screen is more compact. English lines are 16 px.
- **N-13. Icons.** The three strip icons are a pressed hand, a speech bubble and a clipboard, all inline SVG.
- **N-14. Delete confirm style.** The "पक्का मिटाएँ? / Confirm delete" state uses the `--warning` colours. It reverts if he presses another control.
- **N-15. Spacing.** The gap between blocks is 16 px (was 24) on S1, S2 and the P2 and P3 screens, and 24 px on S3. Buttons are 72 px tall (was 96).
- **N-16. Contrast values.** Ratios in 3.1 are my estimates. QA checks AC-57 with a tool; no D-35 value has been changed.
