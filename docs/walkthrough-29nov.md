# User walkthrough, 29 Nov 2026

Main session walked through the app as a citizen at http://localhost:3000 with AI mode on (Claude key set, Wispr off). Input was typed, not spoken. Widths 1280 and 375. Test data cleared afterwards.

## What worked

- English, "No" number, PF story: the app drafted the RTI in one step, the output screen was correct and the English text was RTI-Online-safe. The entry appeared in My RTIs with the right appeal date (29-12-2026).
- Hindi, "Yes" number, Hinglish passport story: it found the file number (DL1078123456789) and asked only for the date. "I don't remember the date" worked, and the typed correction "tareekh 5 January 2026 thi" was understood.
- Ration card story: correctly blocked as a state matter.
- My details by typing: name, address and mobile (98765 43210 → 9876543210) were saved and reviewed.
- The two-column "Your case so far" works at 1280; on a phone it is collapsible.

## Problems found (most serious first)

| # | Where | What a user sees | Why it matters |
|---|---|---|---|
| W1 | Every voice step | "Speaking… tap to reply" stayed for 35+ s; `speechSynthesis.speaking` stayed true. Chrome's speech engine can hang on long utterances and never fire `onend`. | The user thinks the app is busy and waits. This may be part of "stuck at step 2". |
| W2 | Step 3 (read-back) | No "Start again" button (`start-again-s2` is hidden). A new story typed here is treated as a correction ("Sorry, I didn't understand…"). | There is no way out of a wrong draft except reloading the page. |
| W3 | Output, after "No" number | "Not given: claim ID. If you have this information, add it…", shown in amber as a warning, and repeated in the summary and the side panel. | It contradicts the user's own "No" answer and looks like an error. |
| W4 | English chosen | Headings, the tracker, panel values, button labels and "Speaking…" are still Hindi-first. The read-back says "say 'theek hai'" and the example is "number badlo", even after "No" number. | It feels half-translated to an English user. AC-96 only covered prompts. |
| W5 | Step 1 layout | The "Or type here" box comes **above** the question ("Tell me about your stuck application…"), and on a phone the question is cut off by the bottom bar. | The user sees an empty box before knowing what to type. |
| W6 | Date | "applied in March" with no year was accepted with "Ready to file: Yes", and the RTI says "in March". | The RTI is vague, and a PIO may reply asking which year. |
| W7 | Case label | A PF withdrawal is shown as "PF / EPS pension". | It confuses users who never mentioned a pension. |
| W8 | State matter | It is a dead end: "press Start again", with no pointer to the state RTI portal or filing by post. | The user leaves with nothing. |
| W9 | My details, Hindi chosen | "Choose English and speak" is shown, but this screen has no language switch. | It is an instruction the user cannot follow there. |
| W10 | Main screen | The My RTIs count stayed (0) on the hidden screen until Start again. | Minor: it is correct once visible. |

## Not checked

A real microphone, real Hindi and English recognition (the original "garbled transcript"), Wispr Flow, and how phone browsers behave.
