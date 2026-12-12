# Design: Jawab, RTI by voice

Sources: /Users/siddharthprakash/Desktop/RTI/spec.md (including section 3.7, the 28 Nov change, and AC-82 to AC-95, the 29 Nov change) and /Users/siddharthprakash/Desktop/RTI/docs/decisions.md (D-1 to D-49). The design system is D-16, with its colour, decoration, "one screen, one task" and type-size rules replaced by D-35 and D-36 (D-34), and its one-column rule relaxed by D-47. All wording is taken word for word from D-1, D-7, D-17, D-18, D-19, D-24, D-25, D-27, D-28, D-29, D-31, D-33 and D-36 to D-49. This file adds no new wording except the product name "Jawab", used in the top bar.

**29 Nov change (D-41 to D-49), how it is marked.** The 29 Nov rework uses its own "P1" and "P2" labels, which are separate from the 28 Nov priorities (D-41). To keep them apart, 29 Nov items that can be cut are marked **[29 Nov P2]**: the case buttons, the accept button and the D-49 "keep ready" line. If they are cut, delete only the elements marked **[29 Nov P2]**, with their wording (D-41 cut rule). Everything else from 29 Nov is P1 and cannot be cut. Plain **[P2]** and **[P3]** still mean the 28 Nov priorities. Where a 29 Nov change is not marked, it replaces the older text in the same place. The section "Design choices" in 8 lists the 29 Nov choices that are easy to change.

**28 Nov change, how this file is organised.** Sections 3 to 6 (S1, S2, S3) are updated in place for priority 1 (must ship: colour, tracker, headings, summary card). Section 6A is **priority 2** (my details, D-38). Section 6B is **priority 3** (My RTIs, D-39). If priority 3 is dropped, delete section 6B and every My RTIs element named elsewhere; if priority 2 is dropped, delete section 6A and every my-details element (D-34 cut rule). Elements that exist only for priority 2 or 3 are marked **[P2]** or **[P3]**.

**30 Nov change (D-60 to D-66).** Everything for it is in section 11 and is tagged [30 Nov A], [30 Nov B] or [30 Nov C]. Sections 1 to 10 describe the default "My application is stuck" path and are unchanged, apart from the two pointers in section 2 and 4.2. Delete only the tagged elements if a change is dropped (D-65).

**(12 Dec) Final round change (spec.md §3.11, AC-146 to AC-175, Appendix T).** Everything for it is in section 12 and is marked "(12 Dec)". Sections 1 to 11 are unchanged except three marked pointers: the section 2 note, the 11.6 Start-again message, and the 11.9 note. If a §3.11.11 cut item is dropped, delete only the elements tagged with its number (section 12.12).

## 0. Assumptions

1. **Design system.** The design system is D-16 (plain HTML, one hand-written CSS file and vanilla JS, no framework, no CDN) with the D-35 palette and D-36 layout on top. The core build already exists, so these existing pieces are reused and only restyled: in /Users/siddharthprakash/Desktop/RTI/public/styles.css the classes `.pair` (`.hi` and `.en` lines), `.card`, `.message`, `.btn` (`.primary`, `.secondary`), `.bottom-bar`, `.hold` and `.hold-label`, `.status`, `.error-list`, `.copy-msg`, `.where`, `.group`, `.steps`, `.case-list`; in /Users/siddharthprakash/Desktop/RTI/public/index.html the screens `#s1`, `#s2`, `#s3`, the `#hold` button, `#prompt-area`, `#transcript`, `#draft`, `#message-card`. Each is named where it is reused. New components (top bar, step tracker, next-step callout, how-it-works strip, summary card, row list) are defined here. Tokens are the D-35 custom properties, which replace the current `--accent`, `--accent-tint`, `--line` and `--disabled-bg` in styles.css.
2. **Screens.** There are six screens:
   - the main (voice) screen (AC-1);
   - the no-draft screen (D-22 calls the D-7d and D-7e outcomes "no-draft screens");
   - the output screen (spec §3.1 step 5);
   - **[P2]** the my details screen (D-38);
   - **[P3]** the My RTIs list screen and the My RTI entry screen (D-39).

   Follow-up, read-back, microphone denied and so on are states of the main screen, not separate screens. The screens marked P2 and P3 have no step tracker (D-36, D-38).
3. **One speak button.** Every voice turn uses the single tap-to-speak button (D-20 as changed by D-43). It is the old hold-to-speak control: the code names `#hold`, `.hold` and `.hold-label` stay. Typing and the on-screen buttons (D-45, D-46) are the other ways to answer.
4. **Typed input (D-46).** Every screen that has the speak button also has one type box and a "भेजें / Send" button: the main screen, the follow-up and read-back screens, and details capture. There is still no editor for the draft itself (D-7h). All other text is read-only and selectable.
5. **No key status.** No screen shows which mode (Chrome, Wispr Flow, rule-based or LLM) is in use. "key not set" appears only in state M-I (D-15, AC-8).
6. **Hindi and English lines.** When a string has a Hindi and an English line, Hindi is on top and English underneath. Only the Hindi line is spoken (D-17). **Exception (D-50, AC-96, confirmed by Siddharth 29 Nov):** when "English / English or Hinglish" is chosen, every prompt, follow-up question, message and next-step line is shown with its English line first and larger (`--fs-prompt` or `--fs-body`, the sizes the Hindi line has today), and the Hindi line second and smaller (`--fs-small`). The English line is spoken, with the first en-IN voice, else any voice whose language starts with "en". The read-back speaks the English draft. With Hindi chosen nothing changes. Headings, buttons, labels and the panel keep Hindi on top. This replaces the D-42 line "Spoken prompts stay in Hindi" and the AC-53 line "none of these lines is spoken" for English (see D-50 in 8).
7. **Design choices not dictated by the D-n decisions.** These are marked **[designer choice]** where they appear and are listed in section 8. Questions that are still open are in section 9.

---

## 1. User flow

1. **Open.** He opens http://localhost:3000 or the live link. The main screen appears in state M-0 (setup): top bar, step tracker at step 1, the heading, then two questions he must answer first: the speaking language (D-42; remembered from last time, otherwise nothing is selected) and "Do you have an application or reference number?" (D-44; always empty). Below them are the next-step line, the type box, the D-27 opening line, [P2] [P3] the My details and My RTIs buttons, the "how it works" strip and notices. The speak button is disabled until both questions are answered. At every step the tracker shows where he is, the heading says what the screen is for, and the next-step line says what to do. If the browser has no speech recognition and no Wispr Flow key is set, it shows M-I instead: the speak button stays disabled, and he can continue by typing once the number question is answered (D-7i, D-46).
2. **Tell the story.** He taps the speak button once (M-REC), speaks, and taps it again to stop. A pause does not stop it. Or he types the story in the type box and taps "भेजें / Send".
   - Recording stops on the second tap, or on its own at 120 s (D-7m).
   - On the very first tap the browser may ask for microphone permission. That tap records nothing. If he allows, the button returns to Ready and he taps it again to speak. **[designer choice]** If he denies, the screen shows M-MIC (D-7a), and typing still works.
3. **Working.** After the second tap, or after Send, the button shows "Working…" and is disabled (M-WORK), and the type box and Send are disabled, until the next prompt is ready. His transcript, or the text he typed, appears on screen as soon as it exists (AC-10).
4. **The app replies.** The next prompt appears as text and is spoken if a Hindi voice exists (M-SPEAK, then M-ASK). It is one of these:
   - a **follow-up** asking for all missing facts in one prompt (D-17 table, or the AC-17 pension prompt, or the D-7g two-case prompt, each combined per D-25). This counts as a round, at most three. It shows the "I don't have it" buttons for the number and the date (D-45), and [29 Nov P2] one button per case option when it asks the case. With "No" chosen on the number question, no round asks for the number (D-44). The follow-up and read-back screens also show "Your case so far" (D-47);
   - a **non-round message**: D-7b (empty or under 2 words), D-7f (other language) or D-7k speak-again. He speaks again;
   - **no draft**: D-7e (state matter) or D-7d (no match after three rounds). The no-draft screen appears, and "Start again" returns to step 1;
   - **read-back** (M-READ): when all facts are known, marked "pata nahi", or three rounds are used.
5. **Answer follow-ups.** He taps the speak button and answers, or types the answer, or taps a "don't have" button for the number or the date, which marks that fact not given with nothing spoken (D-45). When every fact asked in the round is settled by buttons, the round ends and the app moves on. Steps 3 and 4 repeat. A fact he gave or marked "pata nahi" is never asked again (AC-14, AC-16). The case is the exception: "pata nahi" never marks it not given (D-25), and there is no "don't have" button for it.
6. **Read-back.** The draft is shown (D-21) and the D-17 read-back script is spoken. With Hindi chosen the Hindi draft is shown and spoken in Hindi. With English chosen the English draft is shown and spoken in English (D-50).
7. **Accept or correct.** He taps the speak button and replies, or types the reply:
   - **accept phrase (D-2), or [29 Nov P2] the button "ठीक है, आगे बढ़ें / Looks right, continue":** the output screen appears;
   - **understood correction:** the draft updates, and read-back repeats from step 6;
   - **removing the last question:** the AC-21 refusal is played. The draft is unchanged and he replies again;
   - **not understood:** the D-7h message is played and the draft is unchanged. From the second such reply in a row, the editing note is shown as well.
8. **Output.** He sees the ready-to-file status (six checks), then the English text first, with the line telling him to paste it on RTI Online, and then the Hindi text, labelled for post or print only (D-48). He presses "Copy English text" and pastes it into RTI Online himself, following the eight filing steps. He downloads the 30-day reminder (.ics). "Start again" clears the session's facts, transcripts, draft, the number answer and the "Your case so far" panel, and returns to M-0 (D-22 as amended by D-40 and D-44). It does not delete saved details, past RTIs or the remembered language. After he presses the reminder button, the tracker shows all six steps done.

### 1A. Priority 2 flow: my details (D-38)

1. From the main screen (M-0) he presses "मेरी जानकारी / My details", or from the output screen he presses "अपनी जानकारी RTI में जोड़ें / Add my details to the RTI" (shown only when no details are saved).
2. **No details saved:** the details screen opens in capture. The three prompts come one at a time (name, address, mobile). Each is shown and spoken, he answers with the speak button or the type box, and each transcript (or typed text) is shown. Under the explanation the screen also shows the D-48 line telling him to give his name and address in English letters. "छोड़ें / Skip" or a D-7l phrase skips a field. A bad address or mobile answer plays its message and the field is asked again, with no limit on retries.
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
| S1 | Main (voice) screen, states M-0 to M-READ. Steps 2 to 4 are the follow-up and read-back screens, which add the "Your case so far" panel (D-47) | page load, "Start again" | S2, S3 |
| S2 | No-draft screen (variants D-7d, D-7e) | S1 | S1 via "Start again" |
| S3 | Output screen | S1 (accept phrase at read-back) | S1 via "Start again"; [P2] S4 via "Add my details" |
| S4 **[P2]** | My details screen (capture, review) | S1 (M-0), S3 | S1 or S3 via "Back" or, from S3, via Save |
| S5 **[P3]** | My RTIs list | S1 (M-0) | S1 via "Back"; S6 by tapping a row |
| S6 **[P3]** | My RTI entry | S5 | S5 via "Back" or after delete |

**[30 Nov A]** S1, S2 and S3 are also used by the information path. S2 gains the no-department variant and the D-7e variant with the D-58 line (section 11.5).

**(12 Dec)** No new screen. S2 is also reached right after the story (early stop, 12.1). S1 gains new prompts and buttons (12.2 to 12.6), S3 gains two blocks for PF (12.7). See section 12.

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
| `--primary` (saffron) | #C2410C, white text | speak button "ready", copy, download, save and other primary buttons, the callout's left bar | white on it 5.2:1 |
| `--info` (navy) | #1E3A8A, white text | top bar, headings, current tracker step, speak button "listening" | white on it 10.4:1; on bg 9.8:1 |
| `--speaking` (violet) | #6D28D9, white text | speak button "speaking" | 7.1:1 |
| `--thinking` (grey) | #4B5563, white text | speak button "working" | 7.5:1 |
| `--disabled` | #E5E7EB, text #4B5563 | speak button "disabled" | 6.0:1 |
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
- One column, content at most 480 px wide, centred on a laptop. **Exception (D-47):** the follow-up and read-back screens (S1 steps 2 to 4) at 768 px and wider, see 4.6.
- No sideways scrolling at 360 px.
- Long Latin strings break inside words where needed, such as the portal names and rtionline.gov.in.
- **Top bar:** a full-width `--info` bar, 48 px high, "Jawab" in white, `--fs-heading`. It scrolls away with the content. "Jawab" in the bar is plain text, not a button, on every screen.
- **Fixed bottom bar** (`.bottom-bar`) on S1 and S2 only: fixed to the viewport bottom, `--bg` fill, 1 px #E5E7EB top border. It holds the speak button (S1) or "Start again" (S2). It never scrolls. The scrolling content has bottom padding equal to the bar height plus 16 px. This keeps the 160 px speak button on screen without scrolling (see 4.1). **Two exceptions on S1 (29 Nov, designer choices A-3 and A-4 in 8):** in M-0 while the two setup questions are not both answered, the disabled speak button is not in the bar but sits in the page, after the type box; and on the follow-up and read-back screens at 768 px and wider it sits in the left column in the D-47 order.

**Motion.** The only animation is the listening pulse (3.2). With `prefers-reduced-motion`, the ring is shown static. **[designer choice]**

**Icons (D-35).** Inline SVG only, no images, no illustrations, no gradients:
- one microphone, 40 px, inside the speak button;
- one tick, 16 px, in done tracker segments and in the selected language and number buttons (the D-42 tick, reused for D-44 as a designer choice);
- one chevron, 16 px, on the "Your case so far" heading below 768 px (points down when collapsed, up when open; an icon, so no new wording);
- three icons, 32 px, in the "how it works" strip: a hand pressing a button (item 1), a speech bubble (item 2), a clipboard (item 3). **[designer choice]**

### 3.2 The speak button (the focal element on S1)

The button (`.hold`, `#hold`, name kept in the code) is a **160 px** circle (D-35 minimum) with the 40 px microphone centred in it. Its two-line label (`.hold-label`: Hindi at 18 px in `--text`, English at 16 px in `--text-muted`) sits 8 px below the circle, centred. The same button and bar are used by S1 and by the [P2] my details capture. The label stays Hindi over English whichever language is chosen (D-50 covers prompts and messages, not buttons).

| State | Circle fill / icon | Label (D-43) | Enabled |
|---|---|---|---|
| Ready | `--primary` / white | दबाइए और बोलिए / Tap and speak | yes |
| Listening | `--info` / white, plus a pulse ring: `--info` at 30% opacity, growing from 160 to 208 px and fading, 1.2 s loop | बोलिए… रोकने के लिए फिर दबाइए / Listening… tap again to stop | yes (a second tap stops) |
| Working | `--thinking` / white | सोच रहा हूँ… / Working… | no |
| Speaking | `--speaking` / white | बोल रहा हूँ… जवाब के लिए दबाइए / Speaking… tap to reply | yes |
| Disabled | `--disabled` / #4B5563 | दबाइए और बोलिए / Tap and speak, in `--text-muted` **[designer choice: D-43 has no disabled label, so the ready label is reused. The reason is the next-step line in the setup state (4.3A) or the message card (D-7a, D-7i)]** | no |

Each state is shown by both colour and label, never by colour alone (D-35).

**Bar height.** The bottom bar is 8 px padding + 160 px circle + 8 px gap + 55 px label (one Hindi line, one English line) + 8 px padding = **239 px**, about 240 px. If a label wraps (the longest, "बोलिए… रोकने के लिए फिर दबाइए", may take two lines at 360 px), the bar grows by about 29 px, so at most about 270 px. Because the bar is fixed to the viewport, the whole circle is on screen at any scroll position: on a 360 × 740 screen it spans y = 508 to 668, and about 470 to 500 px stay above it for content. See 4.1 for what fits in that space.

Interaction:
- The first tap on the circle starts recording. A second tap on the circle stops it. Tapping elsewhere on the screen does nothing. **[designer choice, replaces "release anywhere"]**
- A pause in speech does not stop recording. If the recogniser ends on its own before the second tap, recording resumes and keeps the earlier text (AC-83); nothing on screen changes.
- At 120 s, recording stops exactly as if he had tapped (D-7m).
- Tapping while in Speaking cancels the speech and starts recording at once (D-20b, kept in D-43).
- A long press must not open the text-selection or context menu.
- While recording or "Working…", the type box, Send, and the language and number buttons are disabled **[designer choice, so an answer cannot change mid-recording]**.

### 3.3 Message card

This card (`.card.message`, `#message-card`) is used for every D-7 message (D-35: "D-7 error messages use `--error`"; AC-56) and for the storage-failure messages (D-38, D-39).
- `--error` card: fill #FEE2E2, text `--error` (#B91C1C), a 4 px left bar in `--error`. Both the Hindi and the English line are in `--error`, sized per the paired rule.
- Any action button (for example "Try again") sits inside the card below the text, as a primary button.
- D-7a, D-7i and D-7k-with-no-Chrome replace the prompt area and disable the speak button, as before. They do not block the type box (D-46). The conversational nudges (D-7b, D-7f, D-7h, D-7k speak-again) use the same `--error` card but appear in the prompt area, do not block the speak button and do not change the tracker step (D-36). With English chosen, a message card shows its English line first and larger (D-50). **[designer choice: the old design showed nudges as plain text; D-35 and AC-56 now colour all D-7 messages]**
- The AC-21 refusal is not a D-7 message. It is a `--warning` card (fill #FEF3C7, text #92400E).

### 3.4 New components (D-35, D-36, D-37)

**Screen frame (D-36).** Every flow screen (S1, S2, S3) stacks, top to bottom: top bar, step tracker, heading, explanation line, the prompt or content, the latest transcript, the next-step line. S1 and S2 then have the fixed bottom bar. Exceptions are in 4.1 (main screen, step 1) and 4.6 (follow-up and read-back screens, D-47) and are marked as designer choices. Earlier turns are not shown as a chat log, except in the "Your case so far" panel on the follow-up and read-back screens, where D-47 lists the answers.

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
1. बटन दबाइए और अपनी समस्या बोलिए, या लिखिए। / Tap the button and tell your problem, or type it.
2. Jawab के सवालों के जवाब दें। / Answer Jawab's questions.
3. RTI कॉपी करें और RTI Online पर फ़ाइल करें। / Copy the RTI and file it on RTI Online.

**Summary card (D-37).** See 6.2 item 2.

**Choice buttons (new, 29 Nov; D-42, D-44).** A group is a label or question pair above a `.btn-row` of two buttons. Each button is `.btn.secondary.compact` from `/Users/siddharthprakash/Desktop/RTI/public/styles.css` (min height 64 px, half width, 8 px gap), with Hindi `--fs-body` over English `--fs-small`. The selected button is shown by the 16 px tick before its Hindi line, a filled `--primary` background with white text, and `aria-pressed="true"`, so it is never shown by colour alone. Nothing is selected on first visit (language) or ever at load (number). The groups are:
- "बोलने की भाषा / Speaking language": "हिंदी / Hindi", "English / English or Hinglish" (D-42);
- "क्या आपके पास आवेदन या रेफ़रेंस नंबर है? / Do you have an application or reference number?": "हाँ, है / Yes", "नहीं है / No" (D-44). The question pair is `--fs-body` Hindi and `--fs-small` English, in `--text`.

**Type box (new, 29 Nov; D-46).** One block, on the main screen, the follow-up and read-back screens, and details capture: a label "या यहाँ लिखिए / Or type here" (Hindi `--fs-body`, English `--fs-small` muted), a multi-line text field (min height 96 px, full width, 1 px #E5E7EB border, `--surface` fill, 18 px text, 3 px `--info` focus outline) and, below it, a `.btn.primary.compact` "भेजें / Send" (full width). Send is disabled when the field is empty. Typed text is shown in the transcript card exactly like a spoken transcript. The field and Send are disabled while recording or "Working…", and on the main screen until the number question is answered (D-44). A disabled field uses the `--disabled` fill and `--text-muted` text. After Send, the field is cleared.

**"Don't have" buttons (new, 29 Nov; D-45).** Full-width `.btn.secondary.compact` buttons stacked under the prompt and its "पता नहीं" line: "मेरे पास {N_hi} नहीं है / I don't have the {N_en}" when the prompt asks the number, and "मुझे तारीख़ याद नहीं / I don't remember the date" when it asks the date. A tapped button disappears and nothing is spoken. They never appear for the case.

**Case buttons [29 Nov P2] (new; D-45).** When a prompt asks the case, one `.btn.secondary.compact` per option, stacked, above any "don't have" buttons: the eight D-18 `label_hi / label_en` values for "which department", three for the AC-17 pension prompt (PF / EPS pension, Central government pension, NPS), or the two named cases for the D-7g prompt.

**Accept button [29 Nov P2] (new; D-45).** In read-back, below the draft card and the editing note: a `.btn.primary` "ठीक है, आगे बढ़ें / Looks right, continue".

**"Your case so far" panel (new, 29 Nov; D-47).** A `.card` with a heading row, six rows and no actions. Defined in 4.6.

---

## 4. S1, the main (voice) screen

**Purpose.** Hold one conversation, by voice or by typing: the story, the follow-ups, then read-back and accept or correct. It shows where he is (tracker), what the screen is for (heading, explanation), what to do next (next-step line) and the one big button. **Making each step's purpose obvious (Siddharth's 29 Nov complaints: "hard to understand", stuck at step 2).** Every state answers three questions in the same place, in this order: where am I (tracker), what is this for (heading and explanation), what do I do now (next-step line, directly under the question or prompt it refers to). At step 2 the thing he is asked for is the first block he sees after a new prompt, and the way out of every question he cannot answer (the "I don't have it" button, or typing) sits directly under that question. Steps 2 to 4 also show "Your case so far" so he can see what the app has understood (4.6).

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
| बोलने की भाषा / Speaking language     |  29 Nov: choice group 1 (D-42)
| [ हिंदी / Hindi ] [ English / English|  two buttons, 64 px, tick on the
|                    or Hinglish ]     |  selected one
| क्या आपके पास आवेदन या रेफ़रेंस नंबर है?  |  29 Nov: choice group 2 (D-44)
| Do you have an application or        |
| reference number?                    |
| [ हाँ, है / Yes ] [ नहीं है / No ]     |
| +--[saffron bar]-------------------+ |  next-step callout, now under the
| | अब: पहले ऊपर दिए विकल्प चुनिए।    | |  options it refers to (D-43)
| | Now: first choose the options    | |
| | above.                           | |
| +----------------------------------+ |
| या यहाँ लिखिए / Or type here           |  type box (D-46), disabled until
| [ text field            ] [ भेजें ]   |  the number question is answered
| ( disabled speak button, in the page |  setup state only, see 4.1
|   until both questions are answered )|
| [D-7c no-Hindi-voice notice, if any] |
| D-27 explanation line (Hindi,        |  the D-27 line, about 275 px tall,
| English)                             |  runs below the fold; scrolls
| [P2 My details] [P3 My RTIs (n)]     |  [P2][P3] row of two secondary buttons
| +-- how it works strip -----------+ |  strip, 3 numbered icon rows
| | (1) icon  (2) icon  (3) icon     | |
| +----------------------------------+ |
| Legal notice (AC-6)                  |  notices, last in the scrolling
| Privacy line (D-33 / D-40, AC-7)     |  content
+--------------------------------------+  <- fixed bottom bar starts here, but
|            ( saffron circle,         |  only once both questions are
|           160 px, mic icon )         |  answered; circle 160 px, label
|           दबाइए और बोलिए               |  below, bar about 240 px
|            Tap and speak             |
+--------------------------------------+
```

States after step 1 are the follow-up and read-back screens, laid out in 4.6: the step's heading and explanation (D-36), the current prompt (`#prompt-area`) with its buttons, the transcript card (`#transcript`), the next-step line, the speak button, the type box and, in read-back, the questions header, the draft card (`#draft`) and the editing note, with "Your case so far" beside or below them.

**Main action at 360 × 740, state by state (29 Nov).** The phone is 740 px high. The fixed bar takes about 240 px (3.2), leaving about 500 px above it. Heights below are estimates at 328 px content width: top bar 48, tracker 96, step 1 heading about 135 (the earlier "about 72" was too low: the Hindi heading wraps to two 38 px lines and the English to two 29 px lines), a choice group about 125 (language) or 185 (number question), the next-step line about 110, the type box about 160, gaps 16 px.

| State | Main action | Where it is at 360 × 740 |
|---|---|---|
| M-0, setup not complete (nothing chosen, or number not answered) | the two choices | top bar + tracker + heading + 2 groups + gaps = about 650 px, so with the speak button disabled it cannot also be fixed in a 240 px bar: 650 + 240 > 740. **So in this state the speak button is not fixed. It sits in the page after the type box, disabled, and the two groups and the next-step line fill the screen (about 765 px, the callout's last lines at the very bottom).** [designer choice A-3] |
| M-0, setup complete | the speak button | fixed in the bar (y = 500 to 740). When the second answer is given, the page scrolls so the next-step line is at the top of the 500 px above the bar, which then shows the next-step line and the type box (about 270 px). [designer choice A-3] |
| M-REC, M-WORK (story) | the speak button | fixed in the bar |
| M-MIC, M-I | the type box (and "Try again" in M-MIC) | the message card, the next-step line and the type box fit in 500 px once scrolled to the prompt area |
| Step 2 (follow-up) | the prompt and the "don't have" buttons | page scrolls to the top of the prompt area (below). Prompt pair about 160 px, "पता नहीं" line about 85 px, buttons 2 × 64 + 8 = 136 px, gaps 32 px = about 410 px, inside the 500 px. Case buttons [29 Nov P2] (eight buttons, 8 × 64 + gaps = about 570 px) scroll |
| Step 3 and 4 (read-back) | the speak button and the accept button | the speak button is fixed in the bar. The read-back sentences and the draft scroll above it. [29 Nov P2] the accept button is below the draft |

Rules that follow from this:
- The speak button is in the fixed bar (`.bottom-bar`), not in the page flow, in every S1 state except the setup state above. Everything above it scrolls and can never push it off screen.
- The circle stays at 160 px or more and every target at 48 px or more. Nothing is shrunk to make the numbers fit. If Siddharth prefers the speak button fixed in the setup state too, the two choices cannot both be visible without scrolling at 360 × 740, and that is the trade-off to decide (see A-3).
- The tracker is the compact form in 3.4 (one 28 px row and two 16 px text lines), not stacked blocks.
- The "how it works" strip sits **below** the D-27 line, in the scrolling area, so it is neither above the button nor above the fold. **[designer choice, requested by Siddharth; AC-54 says the strip is between the heading and the D-27 line, so AC-54 and D-36 need the one-word change "between the heading and the D-27 line" to "after the D-27 line". See N-1.]**
- The content scrolls when long. In M-READ the draft card is reached by scrolling, which is expected.
- When a new prompt appears, the page scrolls to the top of the prompt area, so the new question and its buttons are what he sees first. The heading and explanation are just above it. **[designer choice; it trades the tracker being out of view for the question being in view]**

**Order of the next-step line.** D-36 puts the next-step line after the transcript. On the main screen in step 1 (M-0, M-REC, M-WORK) it goes directly under the two choice groups instead, above the type box and the D-27 line. D-43 words the setup line as "the options above", so it must be below the options. (Was: directly under the heading; N-2 is changed.) On the follow-up and read-back screens it follows D-47: after the "don't have" buttons.

**Opening line in step 1.** The D-27 line now sits below the type box. It is the explanation line of step 1, and it is on screen only and not spoken. D-50 lists prompts, follow-ups, messages and next-step lines, not explanation lines, so it stays Hindi over English in both languages. **[designer choice A-5; confirm]**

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
   - **[30 Nov B, C]** With `stt: true` or `tts: true` the line names the speech provider. The word-for-word changes are in 11.8.
4. **No-Hindi-voice notice (D-7c).** Shown only when `speechSynthesis.getVoices()` has no voice whose language tag starts with `hi`.
   - Hindi: "इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है, सवाल स्क्रीन पर पढ़ें।"
   - English: "No Hindi voice in this browser; read the questions on screen."

   Chrome loads its voice list after page load, so the check runs once that list has loaded (the `voiceschanged` event, or a non-empty list). It does not run on the first, possibly empty, read. Once decided, the notice stays for the whole session and appears directly under the header.

   When the notice is shown, nothing is spoken: the Speaking state is skipped and the button goes straight to Ready (AC-33).

   **Voice choice (D-33).** When choosing the Hindi voice, the app prefers a `hi` voice with `localService === true`. It uses a `hi` voice with `localService === false` only if no local one exists. Nothing on screen changes with this choice.
5. **Speak button** (3.2), in the fixed bottom bar (except in the M-0 setup state, 4.1).
6. **Heading, explanation line and next-step line** for the state (D-36, D-43), with the tracker. Their wording is in 4.3A. With Hindi chosen none of it is spoken. With English chosen the next-step line is shown English first and larger and, per AC-96, is spoken in English (see A-2 in 8 for the clash with AC-53).
7. **Type box** (3.4), on every S1 state that has the speak button.

### 4.3 States

| State | Tracker step (AC-52) | Prompt area | Transcript card | Draft card | Button | Notes |
|---|---|---|---|---|---|---|
| **M-0 Setup (empty)** | 1 | none (the D-27 line is the explanation line); the language and number groups, the type box, the strip and [P2] [P3] buttons show | hidden | hidden | Disabled until both groups are answered, then Ready | First load and after "Start again". Language is preselected if remembered; the number question is always empty. The type box is disabled until the number is answered. The panel is not shown. The D-27 line is on screen only, not spoken. |
| **M-REC Listening** (story) | 1 | none; D-27 line, strip stay | the previous transcript is cleared when the press starts | unchanged | Listening | |
| **M-WORK Working (loading)** (story) | 1 | none | his new transcript, as soon as it exists | unchanged | Working (disabled) | Covers transcription, rule-based logic and LLM calls (up to 15 s, then the rule-based fallback, AC-40). No spinner and no extra text. The button label "सोच रहा हूँ… / Working…" and the grey `--thinking` fill are the loading signal. |
| **M-SPEAK Speaking** | 2 (follow-up) or 3 (read-back) | the new prompt (text appears before speech starts) | the latest transcript stays | as in the state it belongs to | Speaking | Only with a voice for the chosen language (`hi` for Hindi, en-IN or `en` for English). When speech ends, the state becomes M-ASK or M-READ. The panel is shown (4.6). |
| **M-ASK Awaiting reply** | 2 | the current prompt, its "पता नहीं" line, [29 Nov P2] case buttons, then "don't have" buttons | the latest transcript | hidden | Ready | Follow-up rounds and non-round nudges. A nudge keeps the step it interrupts, and the prompt with its buttons is shown again under it (D-45). The strip and [P2] [P3] buttons are not shown. The panel is shown. |
| **M-REC / M-WORK while answering a follow-up** | 2 | unchanged | as above | hidden | Listening, Working | |
| **M-READ Read-back** | 3 | the read-back sentences (4.4.4) | the latest transcript | the draft in the chosen language: Hindi draft for Hindi, English draft for English (with the [P2] applicant block, if saved) | Ready (after Speaking) | See 4.4.4. [29 Nov P2] the accept button shows under the draft. The panel is shown. |
| **M-REC / M-WORK while replying in read-back** | 4, from the press until the reply is handled | unchanged | cleared on press, then the new one | unchanged | Listening, Working | After an understood correction the step goes back to 3 with the new read-back. |
| **M-MIC Mic denied (error)** | unchanged from before the press | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.1. The type box stays enabled. |
| **M-I No speech input (error)** | 1 | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.2. The type box is enabled once the number question is answered. |
| **M-WE Wispr failed, no Chrome (error)** | unchanged | replaced by an `--error` card | hidden | hidden | Disabled | 4.5.3. The type box stays enabled. |

The "success" outcome of S1 is the move to S3 after an accept phrase. AC-51 lists D-7a (M-MIC) among the screens that show the tracker; M-I and M-WE also show it, at the step stated above.

### 4.3A Headings, explanation and next-step lines for S1 (D-36, word for word)

All are shown as Hindi above English, except that with English chosen the next-step line is English above Hindi, larger, and spoken in English (D-50, AC-96). With Hindi chosen they are not spoken. The tracker text uses the D-36 step names. The next-step lines are the D-43 reissued lines.

| Screen state | Heading | Explanation | Next-step line |
|---|---|---|---|
| M-0, setup not complete: no language chosen, or the number question not answered | अपनी अटकी अर्ज़ी के लिए RTI बनाइए / Make an RTI for your stuck application | the D-27 line (4.4.0) | अब: पहले ऊपर दिए विकल्प चुनिए। / Now: first choose the options above. |
| M-0, M-REC, M-WORK (step 1), both answered | as above | the D-27 line (4.4.0) | अब: बटन दबाइए और अपनी बात बोलिए, फिर रोकने के लिए दोबारा दबाइए। या नीचे लिखिए। / Now: tap the button and tell your story, then tap again to stop. Or type it below. |
| M-SPEAK, M-ASK (step 2) | कुछ और जानकारी चाहिए / A few more details needed | RTI पूरा करने के लिए Jawab को ये बातें चाहिए। / Jawab needs these facts to complete the RTI. | अब: बटन दबाकर जवाब बोलिए या लिखिए। जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए। / Now: tap the button and say your answer, or type it. For anything you don't have, tap its 'don't have' button. |
| M-READ (steps 3 and 4) | अपना RTI जाँचिए / Check your RTI | Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है। / Jawab made this draft from what you said. | अब: सही हो तो बटन दबाकर 'ठीक है' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'नंबर बदलो'। / Now: if it is right, tap the button and say 'theek hai', or type it. To change something, say or type it, for example 'number badlo'. |
| M-MIC (D-7a) | the heading of the screen it interrupted | none: the D-7a error card replaces the prompt area (4.3 table; amended 29 Nov to match the build) | अब: ब्राउज़र में माइक की अनुमति दें और 'फिर कोशिश करें' दबाइए, या नीचे लिखिए। / Now: allow the microphone in your browser and press 'Try again', or type below. |
| M-I (D-7i) | the step 1 heading | none: the D-7i error card replaces the prompt area (4.3 table; amended 29 Nov to match the build) | अब: यह पेज Chrome में खोलें, या नीचे लिखिए। / Now: open this page in Chrome, or type below. |
| M-WE (D-7k, no Chrome) | the heading of the screen it interrupted | the explanation of that screen | that screen's own next-step line (D-36 gives no override) |

A D-7 message never changes the screen's step (D-36). The follow-up prompt text itself (4.4.1, 4.4.2) is the "prompt" block under the explanation. In M-ASK after a non-round nudge, the follow-up heading, explanation and next-step line stay, and the nudge shows as an `--error` card in the prompt area.

**Loading and empty.** M-0 is the empty state. M-WORK is the only loading state. There is no spinner and no extra text beyond the button state, as before.

### 4.4 Prompts, word for word

All prompts go in the prompt area.
- **Hindi chosen:** Hindi is spoken when a `hi` voice exists (AC-13). Prompts with English show it underneath.
- **English chosen (D-50, AC-96):** each prompt pair is shown English first at the Hindi line's size, with the Hindi line second at `--fs-small`. The English line is spoken with the first en-IN voice, else any voice whose language starts with "en". This covers follow-ups, the D-25 rounds, the "पता नहीं" line, the nudges and messages, the read-back sentences and the AC-21 refusal. No new wording is used: each English line is the existing half of its pair.
- The D-7c notice is about the Hindi voice. With English chosen it is not relevant to speech; whether to show it is not decided (see open item O-1).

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

**With "No" on the number question (D-44; "No" means he has no application or reference number, designer choice A-1 below, confirmed by Siddharth).** The number is not given from the start. Only the rows "case", "date" and "case + date" are used, and the prompt never asks for the number. The panel shows the number row as "नहीं बताया गया / Not given" from the first follow-up. A number can still be added at read-back with "number badlo".

**Buttons under each follow-up prompt (D-45).** Directly under the prompt and its "पता नहीं" line, in this order:
1. [29 Nov P2] case buttons, when the prompt asks the case (4.4.2 for the pension and two-case prompts);
2. "मेरे पास {N_hi} नहीं है / I don't have the {N_en}", when the prompt asks the number (`{N}` is the same as in the prompt, with the generic label before a case is matched);
3. "मुझे तारीख़ याद नहीं / I don't remember the date", when the prompt asks the date.

A tapped "don't have" button marks that fact not given for the whole run, is never asked again and disappears. Nothing is spoken. When every fact asked in the round is settled by buttons, the round ends and the next prompt or the read-back appears at once. The round counts as one of the three. The buttons are shown again with the prompt after a D-7b, D-7f or D-7k message and on the D-25 pension and two-case rounds. For example, the PF story with "Yes" chosen shows "मेरे पास क्लेम आईडी नहीं है / I don't have the claim ID" and "मुझे तारीख़ याद नहीं / I don't remember the date" under the first prompt. Tapping both goes straight to read-back, and the output lists both under "Not given" with "Ready to file: Yes".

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

**[29 Nov P2] Case buttons on these rounds (D-45).** Part 1 (the pension prompt or the two-case prompt) is followed by its case buttons: three for the pension prompt (PF / EPS pension, Central government pension, NPS), the two named cases for the two-case prompt, each as its D-18 `label_hi / label_en` pair. A tap sets the case exactly as saying it would. Parts 2 and 3 come after them, with the "don't have" buttons for the number and the date. With "No" chosen, part 2 never asks the number, so only the date is asked.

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

After a nudge, the prompt area shows the nudge card, and under it the question it interrupted with its "पता नहीं" line and its buttons again (D-45: the buttons are shown again after a D-7b, D-7f or D-7k message, so a voice-only loop is impossible). The question text is repeated on screen only, not spoken again. **[designer choice, replaces "shows only the nudge"; A-6]** The round count is unchanged. A typed one-word story gets the D-7b message and a typed Tamil sentence gets the D-7f message (AC-88).

**4.4.4 Read-back (M-READ; D-17 script, D-21, D-24, D-28).**

**With English chosen (D-50, AC-96).** The same six items are spoken in English, using the D-28 English line of each pair: items 1, 2, 3 and 6 as in the "On screen" list below, item 4 as "The RTI will ask these questions.", and item 5 as the English D-1 questions of the draft in order. D-1 and D-28 give no English form of the lead-in "सवाल {n}:" (for example "Question 1:"), so none is invented: the English questions are spoken one after another with no lead-in. **[open item O-2]** The prompt area shows each English line first and larger with the Hindi line second. The draft card shows the English D-1 draft, so that what is spoken is also on screen (AC-33). The saved name, address and mobile are not spoken in either language (AC-68).

**Spoken with Hindi chosen, in this order:**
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

The **draft card** shows the full RTI text built from the D-1 template in the chosen language (Hindi for Hindi, English for English), with its line breaks. At 768 px and wider it sits in the left column under the prompt area. **[designer choice A-7: D-47 does not say where the draft card goes]** It is read-only and has no copy button here (copy is on S3). **[P2]** When details are saved, the card ends with the D-38 applicant block ("भवदीय, / आवेदक: / नाम / पता / मोबाइल"), after a blank line, and the block is not spoken (D-38).

Replies in M-READ:
- **Accept phrase (D-2), typed or spoken, or [29 Nov P2] a tap on "ठीक है, आगे बढ़ें / Looks right, continue":** M-WORK, then S3. The tap counts as an accept phrase, so D-6 check 2 passes.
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
  - Granted: the screen returns to the state it was in before the tap (M-0, M-ASK or M-READ), with the button Ready.
  - Denied again: M-MIC stays.
- The speak button is disabled, but the flow can be finished by typing in the type box (D-46; on the main screen after the number question is answered). The next-step line is the D-43 D-7a override (4.3A). The tracker keeps the step it was on.

**4.5.2 M-I, no speech recognition and no Wispr Flow key (D-7i, AC-9).** Shown on load. The text is three lines, exactly:
```
Speech to text: key not set.
इस ब्राउज़र में आवाज़ पहचानने की सुविधा नहीं है, Chrome में खोलें।
This browser cannot recognise speech; open it in Chrome.
```
- Shown in an `--error` card (3.3). Line 1 and line 2 use `--fs-body`, line 3 uses `--fs-small`, all in `--error`. The next-step line is the D-36 D-7i override (4.3A).
- There is no action button, because D-7i specifies none. The speak button is disabled, and the type box works once the number question is answered, so the flow can be finished by typing (D-46). The next-step line is the D-43 override.
- This is the only place "key not set" ever appears (D-15).

**4.5.3 M-WE, Wispr Flow failed and no Chrome recognition (D-7k).**
- Hindi: "आवाज़ को टेक्स्ट में नहीं बदला जा सका, और इस ब्राउज़र में दूसरा तरीका नहीं है। 'फिर कोशिश करें' दबाइए।"
- English: "Your voice could not be turned into text, and this browser has no other way to do it. Press 'Try again'."
- Button (primary, inside the card): "फिर कोशिश करें" / "Try again". It closes the card and returns to the previous state with the button Ready. The next recording goes through Wispr Flow again, the only engine available. **[designer choice]**
- The speak button is disabled while the card shows. The type box stays enabled.

### 4.6 Follow-up and read-back screens: current question and "Your case so far" (D-47)

Applies to S1 steps 2 to 4 only (M-SPEAK, M-ASK, M-READ, and M-REC, M-WORK, M-MIC, M-WE within them). Not on the main screen at step 1, S2, S3, the details screen or My RTIs.

**At 768 px and wider.** Content is at most 960 px wide. The top bar and the tracker span the full width. Below them are two columns with a 24 px gap, about 60 / 40:
```
+------------------------------------------------------------+
| Jawab                                          [navy bar]  |
| [✓][2][3][4][5][6]   tracker, full width                   |
+---------------------------------+--------------------------+
| LEFT: the current question      | RIGHT: the panel         |
| heading                         | आपका मामला अब तक          |
| explanation                     | Your case so far         |
| prompt (+ "पता नहीं" line)       | नंबर है? / Have a number? |
| [P2] case buttons               |   हाँ / Yes               |
| latest transcript               | आपकी बात / Your story     |
| "don't have" buttons            |   (story transcript)     |
| next-step line                  | मामला / Case              |
| speak button                    |   पासपोर्ट / Passport     |
| type box + Send                 | {number label}           |
| [read-back: questions header,   |   नहीं बताया गया / Not    |
|  draft card, editing note,      |   given                  |
|  [P2] accept button]            | आवेदन की तारीख़ / Date    |
|                                 |   applied: अभी बाकी /    |
|                                 |   Still needed           |
|                                 | आपके जवाब / Your answers  |
|                                 |   1. ...                 |
+---------------------------------+--------------------------+
```
- The left column holds, in D-47 order: heading, explanation, prompt, latest transcript, "don't have" buttons (with [29 Nov P2] case buttons above them), next-step line, speak button, type box.
- At 768 px and wider the speak button is in the left column in this order, not in a fixed bar. **[designer choice A-4, so D-47's order holds; the 360 × 740 rule is for phones]**
- The panel is always open at this width, and its heading is not a button. Left column and panel do not overlap (AC-92).

**Below 768 px.** One column, the 480 px rule applies: the current question first (the same blocks as above, the speak button in the fixed bar), then the panel below it, then the legal and privacy notices.
- The panel heading "आपका मामला अब तक / Your case so far" is the toggle: a full-width row, min height 56 px, with the 16 px chevron icon at its right end, `aria-expanded` set, and a 3 px focus outline.
- It is collapsed when the screen first opens. It keeps its open or closed state for the rest of the run (until "Start again"). It opens and closes when the heading is tapped.
- When collapsed, only the heading row shows, so the prompt and the speak button stay in view (D-47).
- No sideways scroll at 360 px (AC-58).

**The panel (both widths).** A `.card` with the heading and six rows in this order, each label Hindi `--fs-body` over English `--fs-small` muted, and its value below in `--fs-body`, weight 600:
1. "नंबर है? / Have a number?": "हाँ / Yes" or "नहीं / No" (the D-44 answer).
2. "आपकी बात / Your story": the story transcript (or the text he typed as the story).
3. "मामला / Case": `label_hi / label_en` of the matched case, or "अभी बाकी / Still needed".
4. "{number_label_hi} / {number_label_en}": the label is the generic "आवेदन या क्लेम नंबर / application or claim number" until a case is matched. The value is the number, or "नहीं बताया गया / Not given", or "अभी बाकी / Still needed".
5. "आवेदन की तारीख़ / Date applied": the date as given, or "नहीं बताया गया / Not given", or "अभी बाकी / Still needed".
6. "आपके जवाब / Your answers": each follow-up answer in order, numbered 1, 2, 3. An answer is the spoken transcript, the typed text, or the label of the "don't have" or case button he tapped. Until the first answer the row shows only its label (no wording exists for an empty list).

"Not given" and "Still needed" are shown as chips: "नहीं बताया गया / Not given" in `--warning` colours and "अभी बाकी / Still needed" in `--text-muted` on `--surface` with a 1 px border, so they differ by wording and shape as well as colour. **[designer choice A-8]**

**How the panel fills in.**
- It is first shown when the first follow-up (step 2) or the read-back appears, so the story has already been handled. Row 1 holds the D-44 answer. Row 2 holds the story.
- Rows 3 to 5 start as "अभी बाकी / Still needed" for anything the story did not give. With "No", row 4's value is "नहीं बताया गया / Not given" from the start.
- After each answer or correction is handled (spoken, typed or tapped), rows 3 to 5 show the new values and row 6 gains one numbered line. A fact marked not given by a button or by "pata nahi" shows "नहीं बताया गया / Not given". A correction at read-back ("number badlo", and so on) updates the row as soon as the new read-back appears.
- The panel is not spoken and not stored (no `localStorage`). "Start again" empties it (AC-92).
- With English chosen, the panel keeps Hindi on top (D-50 does not cover it).

---

## 5. S2, the no-draft screen

**Purpose.** End the attempt without a draft when the case is a state matter or not covered, so no authority is invented (D-7d, D-7e).

**Layout.** This is the same frame as S1 (3.4): top bar, tracker at **step 2** (AC-52), heading, explanation line, [D-7c notice], the list for D-7d, next-step line and notices. The fixed bottom bar holds **"Start again"** in place of the speak button. Reused: `.bottom-bar`, `.btn.primary`, `.case-list` in styles.css.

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

**Action.** "फिर से शुरू करें" / "Start again" clears all facts, transcripts, any draft, the D-44 number answer and the "Your case so far" panel, and goes to S1 M-0 with the number question empty (D-22, D-44). The language stays as chosen. It does not delete saved details or My RTIs (D-40). This screen has no panel and no type box. With English chosen, the D-7d or D-7e message and the next-step line are shown English first and spoken in English (D-50). Speech recognition does not switch back to Wispr Flow (D-23).

**States.**
- This screen has one state (the message). Empty and loading do not apply; success is the return to M-0.
- While the message is spoken, "Start again" stays enabled. Pressing it cancels the speech. **[designer choice]**

---

## 6. S3, the output screen

**Purpose.** Give him everything he needs to file: the ready-to-file status, both RTI texts with copy buttons, where it goes, the fee, the filing steps and the reminder (spec §3.1 steps 5 and 6). It is reached only by an accept phrase at read-back. There is no voice on this screen and no speak button.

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
| [failed checks, only if No; check 6  |
|  lists the characters + D-48 line]   |
| [Not given block, only if any]       |
| +-- सारांश / Summary (D-37) --------+ |  summary card, 5 rows, 6.2 item 2A
| [P2 Add my details button, if none]  |
| [D-48 left-out message(s), if any]   |
|                                      |
| RTI Online पर यही अंग्रेज़ी टेक्स्ट    |  D-48 line for the English text
| पेस्ट करें। / Paste this English ... |
| +----------------------------------+ |
| | English RTI text (D-1, D-48)     | |  card, --fs-body, line breaks kept,
| | ...                              | |  read-only, selectable
| +----------------------------------+ |
| [ अंग्रेज़ी टेक्स्ट कॉपी करें / Copy English text ] |  primary
| (copy feedback line)                 |
|                                      |
| हिंदी टेक्स्ट सिर्फ़ डाक से भेजने ...   |  D-48 line for the Hindi text
| +----------------------------------+ |
| | Hindi RTI text (D-1)             | |
| +----------------------------------+ |
| [ हिंदी टेक्स्ट कॉपी करें / Copy Hindi text ]  |  primary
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
| [29 Nov P2 keep-ready line]          |  D-49, directly above the steps
| 1. Hindi step / English step         |  numbered filing steps
| ... 8.                               |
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

The tracker and the three lines are the D-36 "Output, step 5" and "Output, step 6" rows. The tracker is step 5 when the screen opens. When the .ics button is pressed, the tracker becomes step 6 with all six segments done, and only the next-step line changes (D-36). This screen has no speak button and no bottom bar.

### 6.2 Elements, word for word

0. **Heading, explanation and next-step line (D-36).** Word for word, Hindi above English, not spoken:
   - Heading: "आपका RTI ड्राफ़्ट / Your RTI draft".
   - Explanation: "नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं। / Below are the RTI text, where it goes and the steps to file it."
   - Next-step line at step 5: "अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें। / Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder."
   - Next-step line at step 6 (after the .ics button is pressed): "हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं। / Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder."
1. **Ready-to-file status (D-6, D-19, D-48, AC-29).**
   - All six checks pass: "फ़ाइल करने के लिए तैयार: हाँ" above "Ready to file: Yes", in `--success` (green), with a tick before the Hindi line.
   - Any check fails: "फ़ाइल करने के लिए तैयार: नहीं" above "Ready to file: No", in a `--warning` card (D-35), with a "!" before the Hindi line. Each failed check is listed below it inside the card, one pair per line, Hindi above English, in `--warning` text (D-17):
     1. "एक मामला चुना गया" / "One case selected"
     2. "आपने ड्राफ़्ट स्वीकार किया" / "You accepted the draft"
     3. "टेक्स्ट में कोई खाली जगह नहीं" / "No blanks left in the text"
     4. "3000 अक्षरों के भीतर" / "Within 3000 characters"
     5. "कम से कम एक सवाल" / "At least one question"
     6. **Check 6 (D-48):** "RTI Online के अक्षर" / "RTI Online characters". It fails when the English text has a character outside the RTI Online set (A to Z, a to z, 0 to 9, `, . - _ ( ) / @ : & ? \ %`, space and line break). Nothing in the Hindi text affects it. When it fails, the line sits in the list with each offending character listed after the English name, separated by spaces (for example `#`), and below the list, still inside the same `--warning` card, the D-48 line:
        - Hindi: "RTI Online पर पेस्ट करने के बाद ये अक्षर वहीं बदलें: {chars}"
        - English: "After pasting on RTI Online, change these characters there: {chars}"

        `{chars}` is the same characters, separated by spaces.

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
2D. **[P2] D-48 left-out messages.** For each of the name and the address that has a character RTI Online does not accept, a `--warning` card under the Add my details button (or the summary card), Hindi above English (this part is not covered by D-50):
   - Hindi: "आपके {नाम/पता} में ऐसे अक्षर हैं जो RTI Online नहीं लेता, इसलिए यह अंग्रेज़ी टेक्स्ट में नहीं जोड़ा गया। RTI Online के फ़ॉर्म में इसे अलग से भरें, या 'मेरी जानकारी' में इसे अंग्रेज़ी अक्षरों में लिखें।"
   - English: "Your {name/address} has characters RTI Online does not accept, so it was left out of the English text. Fill it in the RTI Online form, or type it in English letters in My details."

   `{नाम/पता}` and `{name/address}` are the field being named ("नाम" / "name" or "पता" / "address").
3. **English RTI text, first (D-48).** Directly above it, the line:
   - Hindi: "RTI Online पर यही अंग्रेज़ी टेक्स्ट पेस्ट करें।"
   - English: "Paste this English text on RTI Online."

   The text card has the full text from the D-1 English template as changed by D-48 (question 3 reads "Citizens Charter", Devanagari digits become 0 to 9, a name or address RTI Online cannot accept is left out; with the [P2] applicant block if saved).
4. **Copy English button.** "अंग्रेज़ी टेक्स्ट कॉपी करें" / "Copy English text". It copies exactly the English text (AC-23). It is the first copy button on the screen.
5. **Hindi RTI text, second (D-48).** Directly above it, the line:
   - Hindi: "हिंदी टेक्स्ट सिर्फ़ डाक से भेजने या प्रिंट करने के लिए है। RTI Online हिंदी अक्षर नहीं लेता।"
   - English: "The Hindi text is for sending by post or printing only. RTI Online does not accept Hindi letters."

   The text card has the full text from the D-1 Hindi template (with the [P2] applicant block if saved). This line is shown in `--text-muted` styling like an explanation line, not as a warning, so the English text stays the focus. **[designer choice A-9]**
6. **Copy Hindi button.** "हिंदी टेक्स्ट कॉपी करें" / "Copy Hindi text". It copies exactly the Hindi text.
7. **Where it goes (AC-26).** The labels reuse the D-17 step-3 terms, "मंत्रालय/विभाग" / "Ministry/Department" and "लोक प्राधिकरण" / "Public Authority" **[designer choice: D-17 gives no separate labels, so its own portal terms are reused]**. The values are the selected row's `ministry_department` and `public_authority`, exactly as in D-5, in English only.
8. **Fee (D-19, AC-27).**
   - "फ़ीस: ₹10" above "Fee: Rs 10".
   - BPL line: Hindi "BPL कार्ड वालों को कोई फ़ीस नहीं देनी होती; RTI Online पर BPL टिक करें और BPL कार्ड या प्रमाणपत्र अपलोड करें।" above English "BPL card holders pay no fee; tick BPL on RTI Online and upload the BPL card or certificate."
9. **Filing steps (AC-28, D-48).** **[29 Nov P2]** Directly above the list, the D-49 "keep ready" line, Hindi above English, as plain paired text:
   - Hindi: "शुरू करने से पहले तैयार रखें: ईमेल आईडी (OTP के लिए), मोबाइल नंबर, पिन कोड, और BPL हों तो BPL कार्ड की PDF।"
   - English: "Before you start, keep ready: your email ID (for the OTP), mobile number, PIN code, and a PDF of your BPL card if you are BPL."

   Then an ordered list numbered 1 to 8. Each item has its Hindi line above its English line. `{ministry_department}` and `{public_authority}` are the selected row's values.
   1. rtionline.gov.in खोलें और "Submit Request" चुनें। / Open rtionline.gov.in and choose "Submit Request".
   2. दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें। / Read the guidelines, tick the box to accept them, and continue.
   3. अपना ईमेल आईडी (ज़रूरी), मोबाइल नंबर और स्क्रीन पर दिखा सुरक्षा कोड भरें, फिर ईमेल पर आया OTP डालें। / Enter your email ID (required), mobile number and the security code shown, then enter the OTP sent to your email.
   4. मंत्रालय/विभाग "{ministry_department}" चुनें, फिर लोक प्राधिकरण "{public_authority}" चुनें। / Choose the Ministry/Department "{ministry_department}", then the Public Authority "{public_authority}".
   5. अपना नाम, पता, पिन कोड, नागरिकता और BPL हाँ/नहीं भरें। / Enter your name, address, PIN code, citizenship and whether you are BPL.
   6. कॉपी किया हुआ अंग्रेज़ी RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। हिंदी टेक्स्ट वहाँ पेस्ट न करें। / Paste the copied English RTI text into the request text box. Do not paste the Hindi text there.
   7. ₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें। / Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.
   8. सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है। / Submit, and note the registration number shown. Confirmation also comes by email and SMS.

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
| Ready = No (warning) | Status "No" in a `--warning` card with the failed checks listed, including check 6 with its characters and the D-48 "change these characters there" line when it fails. Everything else is unchanged and enabled. |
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

**Frame.** Top bar; heading "मेरी जानकारी / My details" (Hindi `--fs-heading` in `--info`, English `--fs-body` muted); the explanation card (below); the next-step line; the content for the state; "वापस / Back". In the capture states the fixed bottom bar with the speak button (3.2) is shown. Reused: `.card`, `.pair`, `.btn`, `.bottom-bar`, `.hold`, `#transcript`, `#message-card` styles from styles.css.

**Explanation card (D-38, AC-81a), word for word, always shown:**
- Hindi: "यह जानकारी आपके RTI के अंत में जुड़ेगी। यह सिर्फ़ इसी ब्राउज़र में सेव होगी। ब्राउज़र का डेटा साफ़ करने पर यह मिट जाएगी।"
- English: "These details are added at the end of your RTI. They are saved only in this browser. Clearing this browser's data deletes them."

**English-letters line (D-48), word for word, directly under the explanation card, always shown:**
- Hindi: "RTI Online के लिए नाम और पता अंग्रेज़ी अक्षरों में दें: 'English' चुनकर बोलिए या अंग्रेज़ी में लिखिए।"
- English: "For RTI Online, give your name and address in English letters: choose English and speak, or type in English."

**Next-step line (D-43), shown in the capture states:**
- Hindi: "अब: बटन दबाकर बोलिए या लिखिए, या 'छोड़ें' दबाइए।"
- English: "Now: tap the button and speak or type, or press 'Skip'."

**Type box (D-46).** Shown in the capture states, below the transcript card and above "छोड़ें / Skip": the 3.4 type box. Typed answers go through the same cleaning as spoken ones (D-38) and are never sent from the browser (AC-69). It is enabled without the D-44 question (that question exists only on the main screen). The speak button uses the language chosen on the main screen (D-42); the language buttons are not on this screen. If no language was ever chosen, the speak button is disabled and typing works (see open item O-3).

```
Capture state (name)                     Review state
+------------------------------------+   +------------------------------------+
| Jawab                    [navy bar]|   | Jawab                    [navy bar]|
| मेरी जानकारी / My details          |   | मेरी जानकारी / My details          |
| [explanation card, navy left bar]  |   | [explanation card]                 |
| [English-letters line (D-48)]      |   | [Saved banner, after Save]         |
| [next-step callout]                |   | +-- card ----------------------+  |
| अपना पूरा नाम बोलिए।                |   | | नाम / Name                    |  |
| Say your full name.                |   | | Ramesh Kumar   [फिर से बोलें] |  |
| +-- transcript card -------------+ |   | | पता / Address                 |  |
| | "what he said"                 | |   | | नहीं दिया / Skipped  [..]      |  |
| +--------------------------------+ |   | | मोबाइल / Mobile               |  |
| [type box + भेजें / Send]          |   | | 9876543210      [..]          |  |
| [error card, if any]               |   | +-------------------------------+  |
| [ छोड़ें / Skip ]  secondary       |   | [ सेव करें / Save ]  primary       |
| [ वापस / Back ]    secondary       |   |                                    |
+------------------------------------+   |                                    |
| (speak button, bottom bar)         |   | [Delete my details], if saved      |
+------------------------------------+   | [P3 past-RTIs note, if saved]      |
                                         | [ वापस / Back ]                    |
                                         +------------------------------------+
                                         (no bottom bar in review)
```

### 6A.1 Capture states

Each prompt is shown as the current prompt (Hindi `--fs-prompt`, English `--fs-small` muted) and spoken in Hindi. With English chosen, the English line is first, at `--fs-prompt`, and is spoken in English (D-50). The three prompts, in this order (D-38):
1. "अपना पूरा नाम बोलिए।" / "Say your full name."
2. "अपना पूरा पता बोलिए, पिन कोड के साथ।" / "Say your full address, with PIN code."
3. "अपना 10 अंकों का मोबाइल नंबर बोलिए।" / "Say your 10-digit mobile number."

| State | Prompt | Transcript card | Message | Speak button |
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

No bottom bar and no speak button. The review is not spoken. There is no next-step line in this state, because D-38 gives only the capture wording. **[designer choice, N-4]**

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

**Layout.** Top bar; the row's three lines (D-39) in a non-tappable `.card` (same as the list row, without the left bar); the saved English text first, with the D-48 line "RTI Online पर यही अंग्रेज़ी टेक्स्ट पेस्ट करें। / Paste this English text on RTI Online." above it, in a `.card.text` with "अंग्रेज़ी टेक्स्ट कॉपी करें / Copy English text" and its feedback line; then the saved Hindi text, with the D-48 line "हिंदी टेक्स्ट सिर्फ़ डाक से भेजने या प्रिंट करने के लिए है। RTI Online हिंदी अक्षर नहीं लेता। / The Hindi text is for sending by post or printing only. RTI Online does not accept Hindi letters." above it, in a `.card.text` with "हिंदी टेक्स्ट कॉपी करें / Copy Hindi text" and its feedback line (AC-90; the same order and lines as the output screen); "यह RTI मिटाएँ / Delete this RTI"; "वापस / Back". The two copy blocks are the S3 `.group`, `.btn.primary` and `.copy-msg` components, and the copy buttons copy exactly the saved text (AC-74). There is no heading, because D-39 gives none; the three lines head the screen. **[designer choice, N-9]**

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
- **Small screens.** At 360 px every screen fits with no sideways scroll. Every tappable element is at least 48 × 48 px: the speak button is 160 px, rectangular buttons are at least 72 px tall and full width (64 px for the "Speak again" buttons inside the review card), and list rows are at least 72 px tall. On a 360 × 740 screen the speak button is fully visible without scrolling in every S1 and S4 capture state, because it is in the fixed bottom bar (3.2, 4.1). The one exception is the M-0 setup state, where the two choices are the main action and the disabled button sits in the page (4.1, A-3). The type box, the two choice groups and the "don't have" buttons are at least 48 × 48 px (64 px high as designed). This also holds for the priority 2 capture screen. AC-58 (no sideways scroll at 360 px) applies to S4, S5 and S6 too.

---

## 8. Designer choices (not dictated by D-1 to D-33)

These are interaction and presentation details chosen within D-16 where no decision exists. Any of them can be overturned.

1. **Visual values.** Colour values are now D-35's, not mine. Type, spacing and shape values in section 3 are still mine (authorised by the coordinator).
2. **Type mapping.** Four sizes (24, 20, 18, 16, D-35 "at most four"). In a paired string the English line is one size below its Hindi line and never below 16 px. This replaces the old 22/18 mapping, which the 28 Nov change released (D-34).
3. **First tap.** On the first tap, if the browser shows its microphone permission prompt, that tap records nothing. After allowing, he taps again.
4. **Second tap.** A second tap on the circle stops recording. Tapping elsewhere does nothing (29 Nov, D-43; replaces "release anywhere").
5. **Disabled label.** The disabled speak button reuses the ready label. The reason is the next-step line (setup state) or the message card.
6. **Nudges.** After a nudge (D-7b, D-7f, D-7k), the interrupted question is shown again with its buttons (29 Nov, D-45; see A-6).
7. **Read-back on screen (within D-28).**
   - The fact sentences and the closing instruction go in the prompt area, and "RTI में ये सवाल होंगे।" / "The RTI will ask these questions." sits directly above the draft card.
   - The spoken "सवाल {n}:" list is not duplicated, as D-28 allows.
8. **Editing note.** The D-7h editing note stays for the rest of read-back once shown.
9. **Not given.** "Not given" is split into a Hindi line and an English line, with a colon added after "नहीं बताया गया".
10. **Output labels.** The output screen has no section headings. The where-it-goes labels reuse the D-17 step-3 portal terms.
11. **Copy feedback.** "Copied" shows for 2 s. The copy-failure message stays until the next press.
12. **Start again on S2.** It cancels any speech in progress.
13. **M-WE retry.** "Try again" in M-WE returns to Ready, and the next recording uses Wispr Flow again.
14. **Scrolling.** The page scrolls to the prompt when a new prompt appears.
15. **Reduced motion.** The pulse ring is static under `prefers-reduced-motion`.
16. **Plain text URL.** "rtionline.gov.in" in the filing steps is plain text, not a link.
17. **Opening line timing.** The D-27 opening line stays through M-REC and M-WORK for the story, and the first app prompt replaces it.

### Design choices (29 Nov change)

Easy to change. A-1 and A-2 were assumptions, now confirmed by Siddharth (D-50, AC-96, Assumption 22). The rest are mine.

- **A-1. "No" on the number question (confirmed).** "No" means he has no application or reference number, not that he never applied. The number is not given from the start, no round asks for it, and the panel shows it as "नहीं बताया गया / Not given". The wording is D-44's; nothing was added. If this is changed, only the number rows (4.4.1, 4.6 row 4) change.
- **A-2. English chosen (confirmed, D-50, AC-96).** Prompts, follow-ups, messages and next-step lines show the English line first at the Hindi line's size, with Hindi second and smaller, and are spoken in English with the first en-IN voice, else any `en` voice. The read-back speaks and shows the English draft. Headings, explanation lines, buttons, labels and the panel keep Hindi over English. **Clash to settle:** AC-53 says the next-step lines are never spoken, and AC-96 says they are spoken in English. This design follows AC-96 for English and keeps them silent for Hindi. **Gap:** D-1 and D-28 have no English "सवाल {n}:" lead-in, so none is spoken (O-2).
- **A-3. Setup state at 360 × 740.** The two choices, the next-step line and the heading cannot also fit above a fixed 240 px bar (about 650 px of content plus 240 px is over 740). While either choice is missing, the disabled speak button sits in the page after the type box, and the two choices are the main action. When the second answer is given, the page scrolls to the next-step line and the bar appears. The alternative, a fixed bar all the time, hides the number question below the fold. The circle stays 160 px and targets stay 64 px.
- **A-4. Speak button at 768 px and wider on steps 2 to 4.** It is in the left column in the D-47 order, not in a fixed bar.
- **A-5. Explanation lines.** The D-27 line and the other explanation lines stay Hindi over English in both languages, because D-50 does not list them.
- **A-6. Nudges repeat the question.** After a D-7b, D-7f or D-7k message, the question and its buttons are shown again under the message (screen only, not spoken again), because D-45 says the buttons are shown again.
- **A-7. Draft card at 768 px and wider.** It sits in the left column under the read-back sentences. D-47 does not say.
- **A-8. Panel chips.** "नहीं बताया गया / Not given" uses `--warning` colours and "अभी बाकी / Still needed" uses muted text with a border, so the two differ by more than colour.
- **A-9. Hindi text line.** The D-48 "post or print only" line is plain muted text, not a warning card, so the English text is the focus.
- **A-10. Tick on the number buttons.** The D-42 tick is reused for the D-44 answer.
- **A-11. Controls locked while recording.** The type box, Send and the choice buttons are disabled while recording or "Working…".
- **A-12. Page scroll.** On a new prompt the page scrolls to the top of the prompt area, so the question and its buttons are in view and the tracker is just above.

---

## 9. Open items

**29 Nov open items (not blocking the design, need a decision):**
- **O-1.** With English chosen, whether the D-7c "no Hindi voice" notice still shows. The design shows it only when the chosen language has no voice, but there is no string for "no English voice", so none is shown for English.
- **O-2.** The spoken English read-back has no "Question {n}:" lead-in, because D-1 and D-28 give none.
- **O-3.** If no language was ever chosen and he opens My details, the speak button is disabled and he must type. A language chooser is not on that screen.
- **O-4.** AC-53 and AC-96 disagree on whether next-step lines are spoken (A-2). Also D-47 does not say where the speak button goes at 768 px and wider (A-4), and 360 × 740 setup (A-3) needs a decision.

None of the earlier items is blocking. The four earlier items were resolved by D-24 (read-back date wording), D-25 (pension and two-case prompts), D-26 (English line for LLM prompts) and D-27 (opening line). The read-back on-screen text follows D-28. The 28 Nov change leaves the points in "Design choices made overnight" below, for the coordinator to confirm.

---

## 10. Design choices made overnight (28 Nov change)

Siddharth was away, so these were chosen without asking. Each is easy to reverse. No new user-facing string was invented: every string comes from D-35 to D-40 or from the existing design.

- **N-1. "How it works" strip position.** It sits after the D-27 line, in the scrolling area, not between the heading and the D-27 line. Siddharth asked for it below the button or collapsible; there is no collapse label in D-36 and I could not invent one. AC-54 and D-36 say "between the heading and the D-27 line" and need that wording changed. The strip shows only in step 1 states.
- **N-2. Next-step line on the main screen, step 1.** (Changed 29 Nov: it is now under the two choice groups, above the type box and the D-27 line, because D-43 says "the options above".) The D-27 line is about 275 px tall and would otherwise push the instruction below the fold. Other screens keep the D-36 order (after the transcript), or D-47's order on steps 2 to 4.
- **N-3. My details and My RTIs buttons.** They show only in M-0 (not mid-session), as a row of two secondary buttons after the D-27 line.
- **N-4. Details review has no next-step line.** D-38 gives the line only for capture; none is shown in review, so as not to invent wording.
- **N-5. Back on the details screen.** D-38 has no exit string. I reuse "वापस / Back" from D-39. If priority 3 is dropped, the cut rule says no P3 wording may appear, so the PM must either allow this one string or add a D-38 exit string.
- **N-6. "Saved" after Save from the output screen.** D-38 says the app returns to the output screen. A green "सेव हो गया / Saved" banner shows there until "Start again".
- **N-7. Save with all fields skipped.** The Save button is shown disabled, with no message.
- **N-8. My RTIs read failure.** Shown as the empty list, with no message.
- **N-9. My RTI entry has no heading.** The three row lines head the screen.
- **N-10. Fixed bottom bar, 160 px button.** The speak button and its label are in a fixed 240 px bar, so it is on screen at 360 × 740 whatever the content. (29 Nov: except in the M-0 setup state, A-3.) This is also why the tracker is a one-row, 96 px form.
- **N-11. Colours for messages.** All D-7 messages, including the conversational nudges, are `--error` cards (AC-56). The AC-21 refusal is a `--warning` card. "Ready to file: No", failed checks and "Not given" use `--warning`.
- **N-12. Type sizes.** Changed to 24, 20, 18 and 16 px (D-35 allows four) so the main screen is more compact. English lines are 16 px.
- **N-13. Icons.** The three strip icons are a pressed hand, a speech bubble and a clipboard, all inline SVG.
- **N-14. Delete confirm style.** The "पक्का मिटाएँ? / Confirm delete" state uses the `--warning` colours. It reverts if he presses another control.
- **N-15. Spacing.** The gap between blocks is 16 px (was 24) on S1, S2 and the P2 and P3 screens, and 24 px on S3. Buttons are 72 px tall (was 96).
- **N-16. Contrast values.** Ratios in 3.1 are my estimates. QA checks AC-57 with a tool; no D-35 value has been changed.

---

## 11. Change of 30 Nov 2026 (D-60 to D-66)

Sources: spec.md section 3.9 and AC-106 to AC-130, decisions.md D-60 to D-66. Three changes, each dropped whole under D-65 (Change A first). Every element and string below is tagged **[30 Nov A]** (information path, D-60 to D-63), **[30 Nov B]** (server speech to text, D-64) or **[30 Nov C]** (Sarvam text to speech, D-66). Cut rule: if a change is dropped, delete only the elements carrying its tag, with their wording; Change C is dropped with Change B or before it. With "My application is stuck" selected (the default), the app is exactly as sections 1 to 10 describe (AC-124). All new Hindi is the PM's unreviewed draft (D-60 note).

A question marked **Q-n** is not decided by D-60 to D-66 or the ACs. Where one blocks a behaviour or a string, this section says "not decided (Q-n)" and does not guess. The questions are returned to the main session.

### 11.0 Assumptions

1. Design system, colours, type sizes, components and the frame are sections 3 and 4 and are reused as they are. No new component is invented.
2. Choice buttons reuse the 3.4 "Choice buttons" pattern: `.btn.secondary.compact` in /Users/siddharthprakash/Desktop/RTI/public/styles.css, the markup of `#lang-hi`, `#lang-en`, `#num-yes`, `#num-no` in /Users/siddharthprakash/Desktop/RTI/public/index.html (lines 23 to 31), and the `aria-pressed` setter in /Users/siddharthprakash/Desktop/RTI/public/app.js (line 153). D-60 says "D-45 style", which is this pattern.
3. Every other screen element named below is an existing one, and is named with its section: the speak button (3.2), the message card (3.3), the type box, the next-step callout, the summary card and the "Your case so far" panel (3.4, 4.6), S2 (section 5), S3 (section 6), the tracker (3.4).
4. D-63 lists the D-36 screen lines (heading, explanation, next-step line) as reused unchanged, except the main-screen heading (D-60). So every line not named below is the existing wording, and any mismatch with this path is reported (11.9), not rewritten.
5. D-51 to D-53, D-56 and D-58 are in decisions.md but have no mention in design.md. They are not backfilled here. The D-58 line is given in 11.5 because AC-112 needs it on this path.

### 11.1 User flow [30 Nov A]

1. He opens the main screen (M-0). "My application is stuck" is selected. He chooses the speaking language as before.
2. He taps "I want information from a government office". The D-44 number question is hidden. The heading changes (11.3).
3. He tells what information he wants, by voice or the type box. The step-1 prompt is shown (11.3).
4. The app asks the department (step 2, prompt 1 of at most 3). He answers by voice or typing.
5. If a value has Devanagari letters where English letters are needed, the English-letters prompt follows for that field (11.4). If a value is over its limit, the too-long prompt follows, without using up a prompt.
6. Read-back (step 3) shows the department and the questions (11.6). He accepts (speak, type, or the accept button) or removes a question. Any other correction gets the Start-again message.
7. The output screen (step 5) shows the department note, the central-only line, both texts, and filing step 4 for this path (11.7). He copies, files on RTI Online, downloads the .ics (step 6).
8. If no department is given after three prompts, S2 shows the no-draft message (11.5). If the department is a state body, S2 shows D-7e with the D-58 line (11.5).
9. "Start again" returns to M-0 with "My application is stuck" selected (D-60, D-52).

### 11.2 Screens [30 Nov A, B, C]

No new screen. This change reuses S1 (path choice, prompts, read-back), S2 (two no-draft variants), S3 (output), and the My RTIs screens S5 and S6 (a new entry has the case label "सूचना हेतु आवेदन / Information request", the department as its authority and the day-30 date; D-63, AC-116). The section 2 table is unchanged except for the S2 note added there.

### 11.3 S1 main screen, state M-0 and step 1 [30 Nov A]

**Path choice.** A group of two buttons, placed between the language group and the D-44 question (D-60, AC-106). Each is `.btn.secondary.compact`, with Hindi `--fs-body` over English `--fs-small`, the 16 px tick before the Hindi line, filled `--primary` with white text when selected, and `aria-pressed` (3.4 pattern). English chosen: English first, as for every button group (D-54).

```
| बोलने की भाषा / Speaking language      |  existing group 1 (D-42)
| [ हिंदी / Hindi ] [ English ... ]      |
| [ (tick) मेरा आवेदन अटका है          ]  |  path group, new
| [   My application is stuck           ] |  selected on every open
| [ मुझे सरकारी दफ़्तर से जानकारी चाहिए  ] |
| [ I want information from a           ] |
| [ government office                    ] |
| क्या आपके पास आवेदन या रेफ़रेंस नंबर है? |  existing group 2, hidden on
```

- **Labels, word for word:** "मेरा आवेदन अटका है / My application is stuck" and "मुझे सरकारी दफ़्तर से जानकारी चाहिए / I want information from a government office" (D-60).
- **Layout [designer choice A-13].** The buttons are stacked full width, not side by side, because the labels are long at 360 px. Height 64 px or more each, 8 px gap.
- **No group label.** D-60 gives none, so none is shown. (Q-1)
- **Default.** "My application is stuck" has `aria-pressed="true"` on first load, after a reload and after Start again. Nothing is stored, no `localStorage` key (AC-106).
- **Tapping "I want information".** It gets `aria-pressed="true"`, the other gets "false", the D-44 group is hidden, and the heading and step-1 prompt change as below. Tapping "My application is stuck" restores the stuck-path screen. Whether the D-44 answer is kept when he switches back is not decided (Q-2).
- **Locked.** The path buttons are disabled while recording or "Working…", like the other choice buttons (A-11, 3.2). **[designer choice A-14]**
- **Setup state.** On the information path the number question does not exist, so what "setup complete" means (speak button enabled, type box enabled, next-step line) is not decided (Q-3). On the stuck path nothing changes except that the stacked path group adds about 152 px (2 x 64 + 8 gap + 16) to the 4.1 setup estimate of about 650 px, so the next-step line is further below the fold at 360 x 740. **[designer choice A-13; estimate]**

**Heading and prompt on the information path (D-60).**

| Element | Wording |
|---|---|
| Heading (replaces "अपनी अटकी अर्ज़ी के लिए RTI बनाइए / Make an RTI for your stuck application") | सरकारी जानकारी के लिए RTI बनाइए / Make an RTI to get government information |
| Step-1 prompt (replaces the D-27 opening line) | आपको कौन-सी जानकारी चाहिए? अपने शब्दों में बताइए। / What information do you want? Tell me in your own words. |
| Tracker, next-step line, type box, speak button | unchanged (D-36, D-43, D-46); see Q-3 for the setup state and 11.9 for the next-step lines |

- The step-1 prompt is "spoken" (D-60), but the D-27 line it replaces is on screen only (4.4.0). When it is spoken, and whether it sits in the D-27 slot or in the prompt area, is not decided (Q-4).
- The "how it works" strip is not mentioned by D-60 to D-63 and is left unchanged. Its item 1 says "problem" (Q-5, minor).
- His answer (spoken or typed) is the information text. It is shown in the transcript card like any transcript. Over 1000 characters is the too-long prompt (11.4).

**States of the main screen on this path.**

| State | What shows |
|---|---|
| Empty | M-0 with the path group, the heading and the step-1 prompt above |
| Loading | M-WORK (button "सोच रहा हूँ… / Working…", disabled). In LLM mode, `/api/llm` runs from the moment the information text is received; the department prompt shows meanwhile (D-61). After the department answer, the button stays Working until the reply or its failure arrives, before the English-letters decision |
| Error | D-7a, D-7b, D-7f, D-7i, D-7k and D-7k with no Chrome are as in 4.4.3 and 4.5. The D-7b and D-7f nudges and the D-7k speak-again do not use up one of the three prompts (D-60) |
| Success | The first follow-up prompt (the department) appears |

### 11.4 S1 follow-up screens (step 2) on this path [30 Nov A]

Screen frame, heading ("कुछ और जानकारी चाहिए / A few more details needed"), explanation, tracker step 2, speak button and type box are the existing ones (4.3A, 4.6). At most three prompts in total, in this order, one item per prompt (D-60). There are no "don't have" buttons and no case buttons (D-60, AC-117). The "पता नहीं" line under the prompt: not decided (Q-6).

| Prompt | Spoken and shown, word for word | Used up? |
|---|---|---|
| 1. Department (always asked) | यह जानकारी केंद्र सरकार के किस विभाग या दफ़्तर से चाहिए? / Which central government department or office should give this information? | yes |
| 2. English letters, department | RTI Online सिर्फ़ अंग्रेज़ी अक्षर लेता है। कृपया इसे अंग्रेज़ी अक्षरों में लिखिए, या 'English' चुनकर बोलिए। / RTI Online accepts only English letters. Please type it in English letters, or choose English and speak. | yes |
| 3. English letters, information text | the same prompt as 2 | yes |
| Too long (information text, {max} = 1000; department, {max} = 100) | यह बहुत लंबा है। कृपया इसे छोटा करके, ज़्यादा से ज़्यादा {max} अक्षरों में बताइए। / This is too long. Please say it more briefly, in at most {max} characters. | no |

- **Field label (D-62).** Prompts 2 and 3 are shown with a field label directly above the prompt, as plain paired text (Hindi `--fs-body` over English `--fs-small` muted): "विभाग / Department" or "आपको चाहिए जानकारी / Information you want". With English chosen the label pair is English first (D-54).
- **Instruction "choose English".** It points to a language choice. D-59 puts the हिंदी / English buttons on the details screen only. Whether they are on the follow-up screen is not decided (Q-7). Typing works either way (D-46).
- **A "pata nahi" answer (D-7l) to the department** is not taken as a department. It uses up a prompt and the department prompt is shown again (D-60). No "कृपया" nudge text is specified for this; the same prompt is repeated.
- **After the third prompt.** A department with no answer goes to S2 (11.5). A value that still has Devanagari letters is kept as given: the draft is made and "Ready to file: No" lists check 6 and the characters (D-62, AC-109).
- **"Your case so far" panel.** Shown at steps 2 to 4 as in 4.6 (collapsed below 768 px, open at 768 px and wider). On this path it has these rows, in this order (D-63, AC-116):
  1. the case label "सूचना हेतु आवेदन / Information request";
  2. the department (value "अभी बाकी / Still needed" until given);
  3. the information text;
  4. the answers list (4.6 row 6, numbered).

  It has no number row and no date row. The row labels for 2 and 3, and whether the D-44 "नंबर है? / Have a number?" row is dropped (it follows from the hidden question), are not decided (Q-8). The information text is the story, so it is not repeated as a separate row if the "आपकी बात / Your story" row is kept (Q-8).
- **States.** Empty: before the department is given, row 2 is "अभी बाकी / Still needed". Loading: M-WORK. Error: nudges as 11.3. Success: the next prompt, or read-back.

### 11.5 S2 no-draft variants on this path [30 Nov A]

Layout, heading, tracker (step 2), next-step line and "Start again" are as in section 5. Reused: `.bottom-bar`, `.btn.primary`, the `--error` message card (3.3).

**Variant: no department (D-60, AC-111).** Shown after three prompts with no department. Heading "यह RTI अभी नहीं बन सकता / This RTI cannot be made yet" (D-36). Message, shown and spoken:
- Hindi: "विभाग का नाम बताए बिना RTI नहीं बन सकता।"
- English: "An RTI cannot be made without the name of the department."

No case list (that is D-7d only). There is no output screen.

**Variant: state body (D-63, AC-112).** The department matched the D-7e state-keyword list. The D-7e message of section 5 is shown and spoken, and below it the D-58 line is shown and not spoken:
- Hindi: "राज्य के मामलों के लिए अपने राज्य के RTI पोर्टल पर (अगर है) आवेदन करें, या उस विभाग के जन सूचना अधिकारी को डाक से RTI आवेदन भेजें, राज्य की तय फ़ीस के साथ।"
- English: "For state matters, apply on your state's RTI portal if it has one, or post an RTI application to the Public Information Officer of that department with the fee set by your state."

The check runs on the department only. An information text with "electricity" and the department "Ministry of Power" is not blocked.

States for both: one state (the message). Empty and loading do not apply; success is the return to M-0 via "Start again".

### 11.6 S1 read-back (steps 3 and 4) on this path [30 Nov A]

Reused: the read-back layout of 4.4.4, the draft card, the editing note, the accept phrases and the [29 Nov P2] accept button "ठीक है, आगे बढ़ें / Looks right, continue" (D-45). The prompt area shows, in this order, each line shown and spoken word for word (D-63):
1. "मैंने यह समझा: आप {department} से जानकारी माँग रहे हैं। / I understood: you are asking {department} for information." In Hindi mode the department is as the Hindi text has it; in English mode, as the English text has it.
2. "RTI में ये सवाल होंगे। / The RTI will ask these questions." (directly above the draft card, as in 4.4.4)
3. Each question, spoken with the lead-in "सवाल {n}: / Question {n}:". On this path the English lead-in "Question {n}:" is given by D-63. It applies to this path only, and O-2 for the stuck path is unchanged.
4. The existing accept line: "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए। / If everything is right, say 'theek hai'. If something needs changing, tell me." In English mode (D-54): "If everything is right, say 'yes'. If something needs changing, tell me. / अगर सब सही है, तो 'हाँ' बोलिए। कुछ बदलना है, तो बताइए।"

No number or date sentence. The draft card shows the D-61 template text in the chosen language, with the D-38 applicant block if details are saved.

**Corrections.**
- **Accept:** goes to S3, as before.
- **Remove a question** (D-2 phrase): the question is removed and the rest are renumbered in both texts. If it is the last question, the draft is unchanged (AC-113). The AC-21 refusal (4.4.4) is not named for this path in AC-113 (Q-9).
- **Any other correction:** the draft is unchanged and this is shown and spoken:
  - Hindi: "विभाग या आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए।"
  - English: "To change the department or the information you asked for, press 'Start again'."
  - **(12 Dec) Changed (spec §3.11.6):** the message is now Hindi "आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए।" / English "To change the information you asked for, press 'Start again'." The department is changed with the "दफ़्तर बदलें / Change the office" button (12.5). If that button is cut ([cut 2]), the old wording stays.

  The card colour for this message, and whether the D-7h message of 4.4.4 (which offers number, date and department changes) is ever shown on this path, are not decided (Q-9).
- **Start again** on this screen: the existing "Start again" button of S2 and S3 is not on S1. Reaching Start again from read-back is not decided (Q-10).

States: loading is M-WORK while an accept or correction is handled; error is the nudge cards; success is S3.

### 11.7 S3 output screen on this path [30 Nov A]

The S3 layout of 6.1 and the states of 6.3 are reused. The changes are:

1. **Department note and central-only line.** Directly above the English-text line of 6.2 item 3 ("Paste this English text on RTI Online"), after the summary card and the D-48 messages, two plain paired text lines (D-63):
   - "विभाग (जैसा आपने बताया): {department}। Jawab ने यह नाम RTI Online पर नहीं जाँचा है। / Department (as you said it): {department}. Jawab has not checked this name on RTI Online."
   - Below it: "यह सिर्फ़ केंद्र सरकार के विभागों और दफ़्तरों के लिए है। / This is for central government departments and offices only."

   Styled as the 6.2 item 5 explanation line (`--text-muted`, not a warning card). **[designer choice A-15]**
2. **Summary card (D-37, D-63).** Rows: "मामला / Case" = "सूचना हेतु आवेदन / Information request"; the department in place of the authority row; "फ़ीस / Fee" = "₹10 / Rs 10". No number or date row. The label of the department row is not decided (Q-11).
3. **Texts.** The English and Hindi texts are the D-61 templates, with the 6.2 labels, copy buttons and D-48 lines unchanged. The "Not given" card does not apply on this path (the department is always given when a draft exists).
4. **Ready to file.** Six checks as 6.2 item 1. Check 1 is "a department is given" and keeps its existing display name "एक मामला चुना गया / One case selected" (D-61). Check 6 lists the Devanagari characters when a value was not retyped (AC-109), with the D-48 line.
5. **Where it goes (6.2 item 7).** The "मंत्रालय/विभाग" and "लोक प्राधिकरण" values come from an authority row, and this path has none (D-63). What the block shows is not decided (Q-12).
6. **Fee and BPL lines** are shown as in 6.2 item 8 (AC-108).
7. **Filing steps.** Steps 1 to 3 and 5 to 8 are the 6.2 item 9 steps. Step 4 is replaced (D-63):
   - Hindi: 'वह मंत्रालय/विभाग चुनें जो "{department}" से मेल खाता हो, या जिसके अंतर्गत यह आता हो, फिर उसका लोक प्राधिकरण चुनें।'
   - English: 'Choose the Ministry/Department that matches "{department}", or the ministry it falls under, then its Public Authority.'
8. **.ics.** The 6.2 item 11 file is reused with the day-30 reminder. The DESCRIPTION line "RTI: {public_authority}, {ministry_department}" has no authority values on this path (Q-12).
9. **My RTIs entry** is saved as in 11.2.

Screen lines (D-36, D-63): heading, explanation and next-step lines are those of 6.2 item 0, unchanged.

### 11.8 Speech in and out

**[30 Nov B] Speech to text through the server (D-64, AC-118 to AC-123).** No new wording and no new screen. The speak button states of 3.2 are the visible states:

| What happens | What shows |
|---|---|
| Recording | Listening: "बोलिए… रोकने के लिए फिर दबाइए / Listening… tap again to stop" (3.2). Stops on the second tap, at 120 s (D-7m), or at the provider's per-request limit if shorter (D-64). The limit's value is not known yet (Q-13) |
| Uploading and transcribing | Working: "सोच रहा हूँ… / Working…", `--thinking`, disabled, as M-WORK. The transcript appears in the transcript card as soon as it exists (AC-10). The provider call times out after 30 seconds, so Working can last up to 30 s here; the 15 s figure in 4.3 and 7 is for the LLM call |
| Provider error, no text, or timeout | The D-7k speak-again message, as a `--error` card in the prompt area, in the words of 4.4.3 ("आवाज़ को टेक्स्ट में बदलने में दिक्कत हुई। कृपया फिर से बोलिए। / There was a problem turning your voice into text. Please speak again."). The button returns to Ready, the type box stays, and the next recording goes to the provider again (D-64, AC-120). This is not M-WE, which is for Wispr Flow with no Chrome |
| Fall back to typing | The type box (D-46), always present. This is the only fallback with STT configured; browser speech is not used (AC-119) |
| STT not configured | Nothing changes: Wispr Flow if its key is set, else browser speech where it exists, else M-I (AC-122). No "key not set" text for the STT key. The first line of M-I, "Speech to text: key not set.", is the existing D-15 wording; whether it can show when STT is off but the Wispr key is also off conflicts with AC-122 (Q-14) |
| Microphone denied | M-MIC, as 4.5.1 |

**[30 Nov C] Text to speech through the server (D-66, AC-125 to AC-130).** No new wording.

| What happens | What shows |
|---|---|
| Playing a spoken line from Sarvam | Speaking: "बोल रहा हूँ… जवाब के लिए दबाइए / Speaking… tap to reply" (3.2, AC-128). Tapping it stops the audio and starts listening (D-20, D-43). If playback has not ended within the D-51 watchdog time, the app goes to Ready |
| Fetching `/api/speak`, up to 10 s before audio | What the button shows is not decided (Q-15) |
| Fallback to the browser voice (`tts: false`, error, empty audio, over 10 s, or no playback) | Nothing visible. The same Speaking state, with the browser voice, from that sentence to the end of that line. No label tells him which voice is in use (this follows the section 0 item 5 "no key status" rule) |
| No browser Hindi voice, `tts: true` | Whether the D-7c notice of 4.2 item 4, and its "nothing is spoken" rule, still apply is not decided (Q-16) |

Next-step lines stay unspoken (D-66, AC-126). With English chosen the existing rules of 4.2 item 6 (A-2) are not changed by this section.

**Privacy line (D-64, D-66, AC-123, AC-130).** The line in 4.2 item 3 changes only when the setting is on. The provider's name is `{provider}` (Q-17, whether it is written "Sarvam AI" or "Sarvam"). Each substitution below is made word for word in both versions of the line (D-33, and the D-40 template):

| Setting | Hindi, from | Hindi, to | English, from | English, to |
|---|---|---|---|---|
| `stt: true` [30 Nov B] | Google (Chrome) या Wispr Flow | Google (Chrome), Wispr Flow या {provider} | Google (Chrome) or Wispr Flow | Google (Chrome), Wispr Flow or {provider} |
| `tts: true` [30 Nov C] | ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है | ऐप जो बोलकर सुनाता है उसका टेक्स्ट {provider} को जाता है | the text the app reads aloud may go to Google's voice service | the text the app reads aloud goes to {provider} |

With both settings off the line is unchanged. If only Change B ships, only the first row applies. The README line is a developer item, not part of this design.

### 11.9 Reused lines that do not fit this path (reported, not rewritten)

- The step-2 next-step line (4.3A) says "...जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए। / ...For anything you don't have, tap its 'don't have' button." This path has no such button (AC-117). D-63 says the D-36 lines are reused unchanged, so the line is kept until the main session decides (Q-18).
- The read-back next-step line (4.3A) gives "'नंबर बदलो' / 'number badlo'" (English mode: "change the date") as the example change. On this path "number badlo" and "change the date" get the Start-again message (AC-113). Same handling, same question (Q-18).
- The D-7h message (4.4.4) offers number, date and department changes. See Q-9.
- **(12 Dec)** Q-10 is answered by the code: "Start again" on the read-back is `#start-again-s1` in /home/user/jawab-rti-voice/public/index.html (D-52). Q-12 and Q-18 are not touched by this round.

### 11.10 Designer choices (30 Nov, easy to change)

- **A-13.** Path buttons stacked full width at 360 px, not side by side; no group label.
- **A-14.** Path buttons disabled while recording or Working.
- **A-15.** The department note and the central-only line are plain muted text above the English-text line, not a warning card.

### 11.11 Questions for the main session

Blocking build: Q-3, Q-4, Q-6, Q-12, Q-14, Q-15, Q-18. The rest can take the design default noted.

- **Q-1.** Does the path group have a label pair (D-60 gives none)? Design default: none.
- **Q-2.** When he switches back to "My application is stuck", is his D-44 answer kept or cleared? Design default: kept for the session.
- **Q-3.** On the information path, is setup complete once a language is chosen (the number question is hidden), so the speak button and type box are then enabled? And what is the setup next-step line? The existing one says "choose the options above".
- **Q-4.** When is the step-1 prompt spoken, and does it sit in the D-27 slot (on screen only today) or in the prompt area?
- **Q-5.** Should the "how it works" strip item 1 ("tell your problem") change on this path? Design default: no.
- **Q-6.** Does the "पता नहीं" line show under the department prompt, given a "pata nahi" answer uses up a prompt and no "don't have" button is offered?
- **Q-7.** The D-62 prompt says "choose English". Are the language buttons on the follow-up screen (D-59 puts them on the details screen only)?
- **Q-8.** Panel row labels on this path: "department" and "information text" wording, and is the "Have a number?" row dropped and "Your story" kept or replaced?
- **Q-9.** Is the AC-21 refusal shown when the last question is removed here? What colour is the D-61 Start-again message? Is the D-7h message ever shown on this path?
- **Q-10.** How does he reach "Start again" from read-back? Existing text only places it on S2 and S3.
- **Q-11.** What is the label of the summary-card row that holds the department?
- **Q-12.** With no authority row, what do the "where it goes" block (6.2 item 7) and the .ics line "RTI: {public_authority}, {ministry_department}" show?
- **Q-13.** The provider's recording limit if shorter than 120 s (D-64 sets it when the provider is chosen).
- **Q-14.** AC-122 says no "key not set" text for the STT key, yet M-I line 1 reads "Speech to text: key not set." when no recognition exists. Does M-I line 1 stay, change or go when STT is off?
- **Q-15.** What does the speak button show while `/api/speak` is fetching (up to 10 s)? Existing states: Ready, Working, Speaking.
- **Q-16.** With `tts: true` and no browser Hindi voice, does the D-7c notice still show?
- **Q-17.** Is `{provider}` written "Sarvam AI" (spec 3.9) or "Sarvam"?
- **Q-18.** The two reused next-step lines in 11.9: keep as they are, or give this path its own wording?

---

## 12. (12 Dec) Final round: "Grievance help, then fix"

Sources: spec.md §3.11, AC-146 to AC-175, Appendix T. Paths below are the repo files at /home/user/jawab-rti-voice/public/ (the same files as the /Users/... paths used above): `index.html`, `styles.css`, `app.js`, `engine/strings.js`.

**What this section is.** No new screen, no new component and no new style. Every new element reuses one that exists. Every string the spec fixes is quoted from spec.md and not repeated here where it is long: the spec section is named instead. Where this section writes a string, it is because spec.md gives it (quoted) or it is an existing string reused (named). **No new wording is invented in this section.** All new Hindi is the product manager's unreviewed draft (spec §3.11).

**Language rule for every new pair (AC-100, D-50).** With English chosen, a new pair on S1, S2 or S3 shows the English line first and larger, using the existing `en-first` classes in styles.css (`.pair.en-first`, `.prompt .pair.en-first`, `.status.en-first`). Buttons, headings and labels keep Hindi on top, as in section 0 item 6. New prompts are spoken in the chosen language like every follow-up; button labels, the order block, the grievance block and the notes are not spoken.

**Components reused (name, file).**
- Prompt, "पता नहीं" line, nudges: `#prompt-area`, `.block.prompt`, `#message-card` (index.html), 3.3, 4.4.1, 4.4.3.
- Choice buttons for statuses and railway options: `#case-buttons` (two-column `.group`, `.btn.secondary.compact`, D-70 A; index.html line 52, `renderCaseButtons` in app.js).
- "I don't have this" buttons: `#dont-have` (`.btn.secondary.compact`, `renderDontHave` in app.js).
- Read-back buttons: `#accept`, `#start-again-s1` (index.html).
- Tracker: `.tracker`, `.seg.done/.current/.upcoming` (styles.css), names `STEP_NAMES` in engine/strings.js.
- Output: `.card`, `.summary-title`, `.group`, `.btn.primary`, `.copy-msg`, `<details class="fold">`, `.muted-line`, `#left-out` (index.html S3).
- S2: `#nodraft-message`, `#nodraft-note`, `#start-again-s2`.

### 12.1 Early stop for state and city bodies (spec §3.11.3, AC-146, AC-147)

**Flow.** He sends the story (speech, or Send). The speak button shows "सोच रहा हूँ… / Working…" and is disabled (M-WORK), the transcript shows. If the story names a body in the §3.11.3 list, the app goes straight to S2. No follow-up, department prompt, confirm prompt or English-letters prompt appears first, on both paths, in both modes, and no `/api/llm` call is made.

**Screen: S2 (section 5, 11.5), unchanged layout.** Tracker step 2, heading "यह RTI अभी नहीं बन सकता / This RTI cannot be made yet", the D-7e message card (section 5, shown and spoken), then the D-58 line below it (11.5, shown, not spoken), the step-2 next-step line "अब: 'फिर से शुरू करें' दबाइए। / Now: press 'Start again'.", the folded notices, and "Start again" in the fixed bar. No case list (that is D-7d only). The D-7e message and the D-58 line are the existing strings, word for word.

| State | What shows |
|---|---|
| Empty | not applicable |
| Loading | M-WORK on S1 until S2 appears |
| Error | none new; D-7a, D-7b, D-7f, D-7i, D-7k as before |
| Success | S2 as above. "Start again" returns to M-0 with "My application is stuck" selected and the D-44 question empty (D-52, D-60) |

**Not stopped** (rows P1-N, W-D, P4-2, AC-112): the app continues as today (central keyword on the stuck path, an exception phrase on the information path). Nothing on screen tells him why.

### 12.2 PF follow-ups: status prompt (spec §3.11.2, AC-151)

Applies to S1 step 2 when the case is `pf` and status is missing. Frame, heading, tracker step 2 and next-step line are the existing ones (4.3A).

**Prompt area, top to bottom:**
1. The round prompt for the other missing facts (4.4.1 rows). When only the status is missing, this part is absent and the status line below is the whole prompt.
2. The status line, appended to the same pair, word for word as in spec §3.11.2 "Follow-ups": "और क्या आपका क्लेम खारिज हुआ था या अभी लंबित है? / And was your claim rejected, or is it still pending?" Spoken with the rest of the prompt.
3. The "पता नहीं" pair (4.4.1), as its own pair.

**Buttons, directly under the prompt** (D-70 A: before the transcript card), in `#case-buttons`, two columns:

| Button | Hindi / English (spec §3.11.2) | Effect |
|---|---|---|
| 1 | खारिज हुआ / Rejected | status = rejected, no count |
| 2 | अभी लंबित है / Still pending | status = pending |
| 3 | पता नहीं / Don't know | status stays not given |

Then, below them, the existing "don't have" buttons for the claim ID and the date when those are also asked (4.4.1). A tapped status button disappears with its group, and nothing is spoken (the D-45 rule). When every fact asked in the round is settled by buttons, the round ends at once. The tapped label is added to "Your answers" in the panel (4.6 row 6). The panel gets no new row (designer choice B-1).

**With English chosen:** the prompt pair is English first. The three buttons keep Hindi on top.

| State | What shows |
|---|---|
| Empty | the prompt and the three buttons |
| Loading | M-WORK after a spoken or typed answer; a button tap handles at once |
| Error | D-7b, D-7f, D-7k cards, with the prompt and the buttons shown again under them (A-6) |
| Success | next prompt, or the identifier prompts (12.4), or read-back |

The status is not asked when it is given in the story, or on the information path.

### 12.3 Read-back for PF and for the new facts (spec §3.11.2, §3.11.5, AC-18 as amended by AC-167)

The read-back screen (4.4.4) keeps its layout and order. After the number and date sentences and before "RTI में ये सवाल होंगे। / The RTI will ask these questions.", it shows, each as its own pair and each spoken in the chosen language, only the items that are given:

- **`pf`**, in this order:
  1. "EPFO दफ़्तर: {office} / EPFO office: {office}" (spec §3.11.2)
  2. "राशि: ₹{amount} / Amount: Rs {amount}" (spec §3.11.2)
  3. the UAN sentence: "मेरा UAN {uan} है। / My UAN is {uan}." (the text sentence of spec §3.11.2)
  4. the status sentence (status_hi / status_en of spec §3.11.2: rejected with its count and date, or "इस पर अब तक निर्णय नहीं हुआ है। / It has not been decided yet.")
- **Every other case:** the identifiers sentence, then each progress-fact sentence, as spec §3.11.5 words them ("मेरे आवेदन की पहचान के लिए विवरण: …" / "Details to identify my application: …", then the fixed fact sentences), in that order.

Pairs for facts that are not given are left out, as today. The questions below it are the D-1 four, or R1 to R4 for a rejected PF claim (spec §3.11.2). The draft card shows the full text as built. A Devanagari office or identifier is shown in the read-back as he gave it and is left out of the English draft text only (12.4).

**Corrections (spec §3.11.4, AC-152, AC-153).** No new screen element and no new message.
- A reply with one or more recognised operations: M-WORK, then every operation is applied in the order said, the draft card and the read-back sentences are replaced by the updated ones, the panel rows update, the read-back is spoken again, and the tracker is step 3 (12.6). Nothing says which operations were applied; he sees them in the new read-back.
- "Remove number" on the "Yes" path: the number sentence disappears from the read-back, and the number shows as "नहीं बताया गया / Not given" in the panel and summary card (as today). After "No" it shows "नहीं है / Don't have one" (D-53).
- A reply with no recognised operation, or a UAN swap when the claim number is not exactly 12 digits: the existing D-7h message (4.4.4), draft unchanged, and the editing note from the second such reply in a row. D-7h wording is not changed.
- The next-step line at read-back is unchanged ("... जैसे 'नंबर बदलो'").

### 12.4 Identifier prompts when there is no reference number (spec §3.11.5, AC-154, AC-156)

**When.** The number is not given by any route ("No" on D-44, the "don't have the number" button, a D-7l phrase), the case is known, and the follow-up rounds are done. Shown before read-back, one identifier per prompt, each asked once, in the spec's table order for the case. An identifier already given is not asked. These prompts do not use up one of the three rounds and are shown even after three rounds. The Aadhaar number is never asked. The passport file number is asked only after "No".

**Screen: S1 step 2 (follow-up screen), existing frame.** Tracker step 2, follow-up heading and explanation (4.3A), the panel (4.6).

**Prompt area:**
1. The prompt, word for word from the spec §3.11.5 table (Hindi above English; English first when English is chosen), spoken. Example (pf): "कृपया अपना UAN बताइए। / Please tell me your UAN."
2. The "पता नहीं" pair (4.4.1). A D-7l phrase leaves the identifier not given (designer choice B-2: the D-31 rule that every follow-up prompt ends with this pair is applied).

**Button, directly under the prompt:** one `#dont-have` button, "मेरे पास यह नहीं है / I don't have this" (spec §3.11.5). A tap leaves that identifier not given, the prompt is not shown again, nothing is spoken, and the next identifier prompt or the read-back appears at once. The tapped label is added to "Your answers" in the panel. The next-step line is the existing step-2 line (4.3A), which already tells him to tap the "don't have" button.

**Answer handling and messages.**
- Speech or typing, cleaned as D-60, at most 100 characters. Over 100: the existing D-62 too-long prompt with {max} = 100 (11.4), not counted.
- UAN not exactly 12 digits: not kept, and the same UAN prompt is shown again once more. No error message is shown, because spec.md gives no wording (question 3 in the report). The second answer, if again not 12 digits, leaves the UAN not given and the flow moves on.
- D-7b, D-7f and D-7k nudges appear as in 4.4.3, with the prompt and the button shown again under them.

**Tracker and panel.** No change to the panel's six rows. The identifier values are not shown in the panel (B-1).

**On the output screen.**
- Given identifiers go into the texts as spec §3.11.5 says. For `pf` they are the UAN and office fields.
- A Devanagari identifier value (or office) is left out of the English text and the grievance text and kept in the Hindi text. The S3 left-out card (`#left-out`, 6.2 item 2D) shows the D-48 message with the field's label in place of {नाम/पता} / {name/address}. The label is the table's label, for example "EPFO दफ़्तर / EPFO office" or "पासपोर्ट सेवा केंद्र / Passport Seva Kendra". D-6 check 6 passes (AC-156). The last sentence of the D-48 message ("or type it in English letters in My details") does not fit an identifier. Spec.md fixes the wording, so it is kept as written (question 4 in the report).
- After "No" the number row shows "नहीं है / Don't have one" (D-53). "Ready to file" is not affected by missing identifiers.

| State | What shows |
|---|---|
| Empty | the prompt, the "पता नहीं" pair, the button |
| Loading | M-WORK after an answer |
| Error | nudge cards, too-long prompt, UAN asked again (above) |
| Success | next identifier prompt, or read-back with the sentences in 12.3 |

### 12.5 Smaller fixes on S1

**Railway zone options (spec §3.11.6, AC-161; Claude mode, information path; [cut 3]).** Replaces the D-71 confirm prompt only when the LLM returned two or more valid `department_options`. With one valid suggestion, or none, the D-71 prompt of section 11 and engine/strings.js (`suggest`, `suggestYes`, `suggestNo`) is unchanged. No-key mode is unchanged.
- Prompt area: "कौन-सा दफ़्तर सही है? / Which office is right?" (spec §3.11.6), spoken, with the "पता नहीं" pair as on the D-71 prompt.
- Buttons in `#case-buttons`, two columns, 2 to 4 option buttons in the order returned, then "नहीं, दूसरा बताऊँगा / No, I'll name it" (the existing `suggestNo` string). An option button shows the department name once, in the button's first line, with no second line (a proper noun; designer choice B-3). No name containing "/" is ever shown (AC-161).
- A tap, or a typed or spoken ordinal or name (spec), sets the department to that option exactly, then the department goes through the D-62, D-63 and §3.11.3 checks as for "Yes, this one". Nothing is spoken on a tap. The option names are not spoken; only the question is.
- "No, I'll name it" gives the D-60 department prompt (11.4 prompt 1), as today.

| State | What shows |
|---|---|
| Empty | not applicable |
| Loading | the options prompt shows while `/api/llm` runs only if the options have already arrived; otherwise M-WORK as in 11.3 |
| Error | stub error or timeout: the D-71 or D-60 behaviour, no options |
| Success | read-back with the chosen department |

**Change the office, information-path read-back (spec §3.11.6, AC-162; [cut 2]).**
- A button "दफ़्तर बदलें / Change the office" (`.btn.secondary`, full width, same style as `#start-again-s1`), on the information-path read-back only, directly after "ठीक है, आगे बढ़ें / Looks right, continue" and before "फिर से शुरू करें / Start again". The D-70 D order of AC-137 is kept. It is never shown on the stuck path. It is hidden while recording or Working (A-11).
- Tap, or a reply with an office word and a change word: the read-back sentences, draft card, questions header, editing note and the three read-back buttons are hidden, and the prompt area shows the D-60 department prompt (11.4 prompt 1, with the "पता नहीं" pair), spoken. The tracker is step 2 and the heading is the follow-up heading while it shows (designer choice B-4, per AC-52). No suggestion options are shown here. If the reply also names an office after those words, that name is used at once and this prompt is not shown.
- Answer: the department goes through D-62 (English-letters prompt, too-long prompt), D-63 and §3.11.3 (state body: S2 with D-7e and the D-58 line, 12.1). On success the read-back is shown and spoken again with the new department in the first sentence (11.6 item 1), the same questions, tracker step 3, and the panel row for the department updated. These prompts do not use the three-prompt budget.
- A D-7l phrase (for example "pata nahi") returns to the read-back with the department unchanged, and no message. An empty or under-2-word speech transcript gets the D-7b nudge and the prompt stays (the existing rule, AC-32). A typed empty box cannot be sent.
- There is no cancel button; "pata nahi" is the way back (designer choice B-5).
- "number badlo", "change the date" and other corrections on this path get the changed Start-again message (11.6, spec §3.11.6), shown and spoken.

| State | What shows |
|---|---|
| Empty | not applicable |
| Loading | M-WORK |
| Error | D-7b, D-7f, D-7k nudges; English-letters and too-long prompts |
| Success | read-back with the new department; or S2 for a state body |

### 12.6 Tracker, Send button and microphone (spec §3.11.6)

**Tracker, both paths ([cut 1], AC-160).** The tracker (3.4, `STEP_NAMES`) uses the existing marks (tick, filled number, outlined number) and the existing names. Step 4 is "चरण 4 / 6: स्वीकार या सुधार / Step 4 of 6: Accept or correct".

| Moment | Segments | Text |
|---|---|---|
| Read-back shown, nothing yet done | 1 and 2 ticked, 3 current | चरण 3 / 6: ड्राफ़्ट जाँचिए |
| First speak-button tap, or first character typed in the type box, or tap on "ठीक है, आगे बढ़ें / Looks right, continue" | 1 to 3 ticked, 4 current | चरण 4 / 6: स्वीकार या सुधार |
| Reply handled: correction read back, or a D-7h or nudge message | back to 3 current | as row 1 |
| Microphone denied (D-7a) | the step before the tap (4.3) | |
| Output screen, reached by "Looks right, continue", by typed "yes" or by "theek hai" | 1 to 4 ticked, 5 current | चरण 5 / 6: कॉपी और फ़ाइल |
| .ics button pressed | all six ticked | चरण 6 / 6: रिमाइंडर / Step 6 of 6: Reminder, with the D-36 step-6 next-step line (6.2 item 0) |

Step 4 stays until the reply is handled, even if he deletes what he typed (designer choice B-6). Step 4 is never skipped: the output screen always shows 1 to 4 ticked.

**Send button does not move when read-aloud ends (AC-158).** The "भेजें / Send" button (`#type-send`, in `#type-box`) keeps the same position, to within 1 px, from the moment speech starts until 1 second after it ends, at 375×667, on the main screen after setup, on follow-up screens and on the read-back screen, whatever ends the speech (`onend`, the D-51 watchdog, or the end of the audio). Design requirements:
1. The speak bar (`#hold-bar`, `.hold-label`) has the same height in every state. The label area reserves the height of the tallest label at that width (the Listening and Speaking labels wrap to more lines than "दबाइए और बोलिए / Tap and speak"), so changing the label never changes the height. This applies when the bar is in the page (setup state, 768 px and wider, `.bottom-bar.inline`) and when it is fixed.
2. The content's bottom padding (`#s1 .content`) does not depend on the button state.
3. Nothing above the type box is added, removed or resized when speech ends: no notice, no card, no scroll-to-prompt. The app's own scroll (the `scrollIntoView` calls in app.js) runs when a new prompt appears, not when speech ends.
4. The likely cause is the label height change in requirement 1. This is a hypothesis; the build reproduces it first (CLAUDE.md rule 5).

**Microphone visible without scrolling at 375×667 (AC-159).** After the last setup tap (language, path, and on the stuck path the D-44 answer), the speak button is in the fixed bar (`.bottom-bar`, D-70 B, at most 128 px high, so its top is at y = 539 or lower) and lies fully inside the viewport, with no scroll by the tester. The in-page copy used in the setup state is removed at that tap, so the button is not shown twice. At its centre point `document.elementFromPoint` returns the button or inside it, so the bar is above the page content and nothing (type box, cards, the page's own scroll) covers it. This holds with Hindi and English chosen, on both paths, and with saved details and one My RTIs entry (these only add the two M-0 buttons, which scroll). On the information path setup is complete once a language is chosen (D-67 Q-3, `setupMissing` in app.js). After the app's own scroll to the next-step line, the next-step line and the type box fill the 539 px above the bar.

### 12.7 S3 output for PF: order block and grievance block (spec §3.11.7, AC-163 to AC-166)

Only the `pf` case on the stuck path. The other seven cases, and the information path, show the S3 of section 6 and 11.7 with no order block and no grievance block, and keep the D-3 file-today line (AC-166).

**Position.** After the status box and the "Not given" card, and before the summary card, as one wrapper (`.group`). Inside it, top to bottom: the order block, then the grievance block. The wrapper is directly above the summary card, and the grievance block is directly below the order block. spec.md AC-163 ("order block directly above the summary card") and AC-164 ("grievance block directly below the order block") cannot both hold for two separate siblings; the wrapper satisfies both for the block as a whole (question 1 in the report).

```
| [status, failed checks, Not given]       |
| +-- order block (.card) ---------------+ |
| | आपका PF कैसे निकलवाएँ, क्रम से         | |  title, like .summary-title
| | Getting your PF released, in order   | |
| | 1. आज: ... / 1. Today: ...           | |
| | 2. अगर {N} दिन में ... / 2. If ...    | |
| +--------------------------------------+ |
| +-- grievance block (.group) ----------+ |
| | EPFO शिकायत पोर्टल के लिए शिकायत ...   | |  title pair
| | {portal name} {portal URL}           | |  plain text, breaks inside words
| | Jawab ने यह पोर्टल ख़ुद नहीं जाँचा है। | |  .muted-line, while unverified
| | [ शिकायत कॉपी करें / Copy complaint ] | |  .btn.primary, visible
| | (copy feedback line)                 | |
| | > शिकायत का टेक्स्ट देखें / See ...    | |  closed <details class="fold">
| +--------------------------------------+ |
| +-- सारांश / Summary (existing) --------+ |
```

**Order block** (a `.card`; title style as `.summary-title`: Hindi bold `--info`, English muted; the two numbered lines as plain pairs). Wording is spec §3.11.7, word for word: the title "आपका PF कैसे निकलवाएँ, क्रम से / Getting your PF released, in order", line 1 "1. आज: नीचे दी गई शिकायत EPFO के शिकायत पोर्टल पर दर्ज करें। / 1. Today: file the complaint below on the EPFO grievance portal.", line 2 "2. अगर {N} दिन में हल न हो, तो नीचे दिया RTI, RTI Online पर फ़ाइल करें। / 2. If it is not resolved in {N} days, file the RTI below on RTI Online."
- {N}: shown only when research.md records N with a source ([cut 4]: never). Without it line 2 has no "{N} दिन में" / "in {N} days" (spec). Nothing on screen marks N as unverified, because spec.md gives no wording for that.
- **If the grievance text is cut ([cut 5], AC-165):** the grievance block is absent and line 1 is "1. आज: EPFO के शिकायत पोर्टल पर शिकायत दर्ज करें। / 1. Today: file a complaint on the EPFO grievance portal."
- The "file today" line (6.2 item 10) is not shown for `pf`. The `.ics` button, its reminder and the step-6 behaviour are unchanged.

**Grievance block** ([cut 5]; a `.group`, the same pattern as the English-text group in 6.1):
1. Title pair, spec §3.11.7: "EPFO शिकायत पोर्टल के लिए शिकायत (अंग्रेज़ी में) / Complaint for the EPFO grievance portal (in English)".
2. The portal name and URL exactly as recorded in research.md, as plain text (not a link, like "rtionline.gov.in" in the filing steps, 6.2 item 9). Long Latin strings break inside words.
3. While research.md marks them unverified: the `.muted-line` "Jawab ने यह पोर्टल ख़ुद नहीं जाँचा है। / Jawab has not checked this portal itself."
4. Copy button, `.btn.primary`, "शिकायत कॉपी करें / Copy complaint", visible without a tap, with its `.copy-msg` line using the existing D-17 messages "कॉपी हो गया / Copied" and "कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें। / Copy failed. Select the text and copy it yourself." (6.3). It copies exactly the grievance text (AC-164).
5. A closed `<details class="fold">` (no `open` attribute each time S3 is shown), summary "शिकायत का टेक्स्ट देखें / See the complaint text" (at least 48 px high, with the fold marker, as the D-70 E folds), holding the text in a `.card.text` with `lang="en"`.

**Text.** English only, spec §3.11.7 template, built from the same facts as the RTI text. A Devanagari value is left out (12.4).

**English chosen.** The order block and grievance block pairs are English first (AC-100). The summary-title style follows `.summary-title.en-first`.

| State | What shows |
|---|---|
| Empty | not applicable (S3 is reached with a draft) |
| Loading | none; rendered at once |
| Error | copy failure line, as 6.3. Grievance text cut: block absent, fallback line 1 |
| Success | order block, then grievance block, with the fold closed |

**Height.** AC-167 caps the two blocks, fold closed, at 400 px at 375 px width. With the spec's fixed words at 18 and 16 px, the two blocks come to about 800 px (estimate, not measured). Nothing is shortened to reach the cap. QA records the measured value and the main session rules on it, as for the D-70 pixel caps (question 2 in the report).

### 12.8 Designer choices (12 Dec, easy to change)

- **B-1.** The panel gets no PF rows and no identifier rows. Only "Your answers" gains the tapped or typed answers.
- **B-2.** Identifier prompts show the "पता नहीं" pair (D-31).
- **B-3.** Railway option buttons show the name once, no English second line.
- **B-4.** While the office-change prompt shows, the tracker is step 2.
- **B-5.** The office-change prompt has no cancel button; "pata nahi" returns.
- **B-6.** Step 4 stays after he deletes what he typed, until the reply is handled.
- **B-7.** The grievance block sits inside one wrapper with the order block (12.7).
- **B-8.** The portal name and URL are plain text, not a link.

### 12.9 Not in this design (spec §4 and §3.11)

Hindi grievance text, grievance help for other cases or the information path, CPGRAMS, filing for the user, regional office routing and addresses, railway choice in no-key mode, progress facts outside the list, and any change to the main screen, the strip or the other seven cases' wording. S6 (My RTI entry) is unchanged: the grievance text is not saved there (spec §3.11.7 does not ask for it).

### 12.10 Questions that the spec leaves open

Listed in the report to the main session: the order and grievance block position (12.7), the 400 px cap (12.7), the UAN re-ask message (12.4), and the D-48 message tail for identifiers (12.4).

### 12.11 Appendix T cross-reference

W-A, W-A-corr, S1 and C1 to C7: 12.2, 12.3, 12.7. W-B, P1-1 to P1-3 and P1-N: 12.1. W-C, S2 and C8: 12.5. W-D, P4-1 to P4-3: 12.4, 12.6. P2-1 to P2-3: 12.2, 12.3, 12.4. N-1: 12.7 (no blocks).

### 12.12 Cut items (spec §3.11.11)

[cut 1] 12.6 tracker rows 2, 3 and 5 to 6 (step 4 and step 6). [cut 2] the "दफ़्तर बदलें / Change the office" button, its prompt, and the 11.6 message change. [cut 3] the railway options. [cut 4] {N} in order line 2. [cut 5] the grievance block, with order line 1 as its fallback. A cut item's elements and wording do not appear. Never cut: 12.1 to 12.4, 12.3 corrections, the mic visible at 375×667, the Send button fix, the order block.

### 12.13 (12 Dec) Siddharth's answers to the designer's questions

Approved by Siddharth on 12 Dec 2026 ("go with your recommendations"):
1. **Block order on the PF output.** Accepted: one wrapper, the order block first, then the grievance block, both directly above the summary card.
2. **400 px cap on the order and grievance blocks (fold closed, 375 px wide).** The wording stays as the spec fixes it. QA records the measured height and the main session rules on it, as for the D-70 pixel caps.
3. **UAN that is not 12 digits.** Show a message before the prompt is shown again: Hindi "UAN में 12 अंक होते हैं। कृपया फिर से बताइए।" / English "UAN has 12 digits. Please say it again." (Hindi on top, per rule 6; English first when English is chosen, per D-50.) It is spoken like other prompts.
4. **Left-out message for identifiers.** Keep the existing D-48 wording unchanged.
