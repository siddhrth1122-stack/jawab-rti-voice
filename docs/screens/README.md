# Jawab screens: scroll audit

Captured 30 Nov 2026 against http://localhost:3000. Mobile 375x812 (screenshots are 0.5 scale, 375x812 px, one per viewport height, last one clamped to the page bottom). Desktop 1280x800 (scrollHeight only). All input typed in the "Or type here" box. Test details typed on the details screens: Ravi Kumar / 12 MG Road, Pune / 9876543210 (stored only in the browser, cleared afterwards).

Notes
- Step 4 did not appear as its own screen: after "Looks right, continue" the app went straight to step 5/6 (output).
- Path 1 department/case question appeared as one free-text prompt plus 8 department buttons (no separate case-choice screen).
- Path 2: my first typed line was taken as the information, so the app asked the department question (step 2) before the read-back; the separate "information prompt" is the one on the path-2 main screen.
- Mobile "main screen" after details are saved was not measured separately (the path-2 main screen is that state). Desktop value given for it.
- A fixed mic bar (239 px, 29% of the 812 px viewport) is overlaid on most screens; it is not part of the scrollHeight but hides the lower 239 px of every screenshot. Not shown on output, My RTIs, or the state-matter screen (there a fixed "Start again" bar of 91 px).
- The mobile viewport was reset by the harness mid-run once (during the details screen); it was re-applied and the screen re-measured.

## Summary table

| # | Screen | Mobile scrollHeight | Mobile viewports | Desktop scrollHeight | Desktop viewports | Screenshots |
|---|--------|------|------|------|------|------|
| 01 | Main, before setup | 2945 | 3.63 (4 shots) | 2529 | 3.16 | 01-main-before-setup-1..4 |
| 02 | Main, English + "No" number chosen | 2806 | 3.46 (4) | 2409 | 3.01 | 02-main-after-english-no-1..4 |
| 03 | Path 1 step 2: department choice | 3003 | 3.70 (4) | 2421 | 3.03 | 03-step2-department-choice-1..4 |
| 04 | Path 1 step 3: read-back | 3655 | 4.50 (5) | 2644 | 3.31 | 04-step3-readback-1..5 |
| 05 | Path 1 step 5/6: output | 6496 | 8.00 (8) | 5498 | 6.87 | 05-step5-output-1..8 |
| 06 | My details: capture (name prompt) | 1680 | 2.07 (3) | 1514 | 1.89 | 06-my-details-name-1..3 |
| 07 | My details: review (3 fields) | 1455 | 1.79 (2) | 1372 | 1.72 | 07-my-details-review-1..2 |
| 08 | Output after details saved ("Saved" banner) | 6856 | 8.44 (top shot only) | 5857 | 7.32 | 08-output-after-details-saved-1 |
| 09 | My RTIs | 812 | 1.00 (1) | 800 | 1.00 | 09-my-rtis-1 |
| 10 | Path 2 main (information chosen, details saved, 1 RTI) | 2461 | 3.03 (4) | 2119 | 2.65 | 10-path2-main-1..4 |
| 11 | Path 2 step 2: department prompt | 1943 | 2.39 (3) | 1364 | 1.71 | 11-path2-department-prompt-1..3 |
| 12 | Path 2 step 3: read-back | 3201 | 3.94 (4) | 2484 | 3.10 | 12-path2-readback-1..4 |
| 13 | Path 2 step 5/6: output | 5638 | 6.94 (7) | 4896 | 6.12 | 13-path2-output-1..7 |
| 14 | State matter ("ration card ... tehsil") | 1472 | 1.81 (2) | 1225 | 1.53 | 14-state-matter-1..2 |
| - | Main with saved details/1 RTI (desktop only) | n/m | n/m | 2593 | 3.24 | none |

Mobile viewport = 812 px, desktop = 800 px. Screenshot files are in this folder as `NN-name-K.jpg`.

## Block heights (mobile, px, in page order)

Common: topbar 48. Every page ends with the notices block (legal line + privacy text) 480 on the step screens. Tracker 90 on step screens.

### 01 Main, before setup (total 2945)
topbar 48 | content 2897: tracker 87, col-main 1996 [heading 106, language choice 162, path choice 182, ref-number choice 162, next-step card 88, prompt 243, type box 257 (label 54, textarea 112, Send 74), mic bar (inline, in flow) 222, My details / My RTIs buttons 74, 3-step strip 338], notices 480. Trailing empty space ~290 below notices.

### 02 Main, English + No (total 2806)
topbar 48 | tracker 90, col-main 1854 [heading 106, language 166, path 186, ref number 166, next-step card 172, prompt 246, type box 257, My details/My RTIs 74, strip 338], notices 480 | mic bar fixed 239 (hold button 160, label 54).

### 03 Path 1 step 2: department choice (total 3003)
topbar 48 | tracker 90, col-main 1945 [heading 67, explain 83, prompt 368 (question 294 + hint 58), transcript card 63, department buttons group 707 (8 buttons x 74), "I don't remember the date" button 74, next-step card 197, type box 257], "Your case so far" panel (collapsed) 90, notices 480 | mic bar fixed 239.

### 04 Path 1 step 3: read-back (total 3655)
topbar 48 | tracker 90, col-main 2597 [heading 67, explain 54, prompt 410 (understood 205, date 58, confirm hint 115), transcript 92, next-step card 226, type box 257, "The RTI will ask these questions" 54, RTI text card 1128, "Looks right, continue" 74, "Start again" 74], case panel 90, notices 480 | mic bar fixed 239.

### 05 Path 1 step 5/6: output (total 6496)
topbar 48 | content 6448: tracker 90, heading 67, explain 109, next-step card 197, "Ready to file" 70, summary card 749, "Add my details" button 74, English text group 1289 (label 54, RTI text card 1128, Copy button 74), Hindi text group 1171 (note 138, Hindi card 927, Copy button 74), where-it-goes 202, fee + BPL 218, "keep ready" 163, 8 filing steps 1257, "file today" + reminder button 199, disclaimer 109, "Start again" 74. No mic bar.

### 06 My details: capture, name prompt (total 1680)
topbar 48 | heading 67, explain card 172, English-letters hint 109, language choice 137, next-step card 88, prompt group 421 (prompt 58, type box 257, Skip 74), Back 74 | mic bar fixed 239.

### 07 My details: review (total 1455)
topbar 48 | heading 67, explain card 226, hint 138, group 790 (stale transcript card "9876543210" 63, fields card 621 = three rows of 174/191/191 each with a "Speak again" button, Save 74), Back 74. No mic bar.

### 08 Output after details saved (total 6856)
Same as 05, plus a green "Saved" banner 88 at the top. English text group grows to 1462 and Hindi group to 1343 (details appended to the letters). Rest as 05.

### 09 My RTIs (total 812, page exactly one viewport)
topbar 48 | content 676: heading 67, explain card 172, RTI list (1 item) 176, "Delete all" 74, Back 74. No mic bar.

### 10 Path 2 main (total 2461)
topbar 48 | tracker 90, col-main 1509 [heading 106, language 166, path 186, next-step card 172, prompt 83, type box 257, My details/My RTIs 74, strip 338], notices 480 | mic bar fixed 239.

### 11 Path 2 step 2: department prompt (total 1943)
topbar 48 | tracker 90, col-main 885 [heading 67, explain 83, prompt 147, transcript 92, next-step card 143, type box 257], case panel 90, notices 480 | mic bar fixed 239.

### 12 Path 2 step 3: read-back (total 3201)
topbar 48 | tracker 90, col-main 2143 [heading 67, explain 54, prompt 246, transcript 63, next-step card 309, type box 257, "RTI will ask" 54, RTI text card 783, Looks right 74, Start again 74], case panel 90, notices 480 | mic bar fixed 239.

### 13 Path 2 step 5/6: output (total 5638)
topbar 48 | content: tracker 90, heading 67, explain 109, next-step card 197, ready 70, summary card 440, department-not-checked note 221, English text group 944, Hindi text group 912, where-it-goes 138, fee 218, keep-ready 163, steps 1232, reminder group 199, disclaimer 109, Start again 74. No mic bar.

### 14 State matter (total 1472)
topbar 48 | tracker 90, heading 67, red message card 252, state-matter advice 246, next-step card 88, notices 480 | fixed "Start again" bar 91 at the bottom.

## Observations for the scrolling review
- Every step screen on mobile is 2.4 to 8 viewports tall. The notices block (480) and the privacy text sit below the action on every page; on the main screens the primary action (mic) is fixed, but type box, buttons and "My details / My RTIs" are 2 to 3 viewports down.
- Path 1 step 2: the 8 department buttons alone are 707 px (about 0.9 of a viewport); the type box is below them.
- The fixed mic bar (239 px) covers 29% of the viewport on all voice screens and is not in the scroll height.
- Read-back screens: the confirm buttons ("Looks right, continue", "Start again") are at the very bottom after the RTI text card (783 to 1128), 3 to 4 viewports down. The mic bar says "Speaking..." while the text is read aloud.
- Output: 6.9 to 8.4 viewports on mobile; the reminder download and the Start again button are at the very bottom; the "Add my details" button is about 1.2 viewports down.
- Details review shows a stale transcript card ("9876543210") above the three fields.
