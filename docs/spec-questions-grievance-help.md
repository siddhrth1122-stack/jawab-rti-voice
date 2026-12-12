# Spec questions: grievance help (final round)

Status: waiting for Siddharth's answers. No spec.md has been written for this yet.

The product manager ran /spec in CHECK mode on 7 Dec 2026 and returned the 24 questions below. To continue, answer them by number, then run CHECK mode again with the prompt below and all the answers. Answer "not sure" or "you decide" for any item, and it will be recorded under "Open questions" in the spec.

## The /spec prompt

Final round of the hackathon for Jawab (RTI by voice). Siddharth chose the direction "Grievance help, then fix". 

Direction: reposition Jawab from "RTI drafter" to "get my stuck PF / pension / passport (etc.) case resolved", with RTI as one lever among others (department grievance portals such as EPFO's grievance portal or CPGRAMS, RTI, first appeal). Start with PF claims. Possible revenue: flat fee well below what PF consultants charge, or sold to CSCs / NGOs / legal-aid desks.

Then fix the six problems found in the 7 Dec end-to-end walkthrough of the live app (https://jawab-rti-voice.vercel.app):
1. Everyday state/municipal problems (e.g. "Lucknow Nagar Nigam" roads) dead-end only after the whole story is told; the app first asks which central office.
2. PF story "UAN is 100234567890 ... rejected twice without reason" gave a draft that used the UAN as the claim number and said "It has not been decided yet"; the Pune office and Rs 48000 amount were dropped; no follow-up questions.
3. Corrections in everyday words fail with "Sorry, I didn't understand" (e.g. "That number is my UAN, not the claim number", "remove the claim number"); there is no way to say "it was rejected, not pending". Only "change the number to ..." works.
4. Answering "No" to the reference number is accepted, so the passport draft cannot identify the case; "police verification done" was dropped.
5. The Send button jumps about 48 px when read-aloud ends, causing mis-taps on phones.
6. Smaller: step 6 never becomes active (accepting goes from step 3 to 5); step 1 is 2677 px tall on a 375 px phone with the mic out of sight; railways office shown as "Northern Railway / East Central Railway" though RTI Online needs one; changing the office needs Start again.

No final-round brief has been given yet. Keep Claude usage low (Pro plan). Do not change anything not asked for.

## Questions

**A. Conflicts with the current spec. Each needs a yes or no: is the old rule overturned?**

1. Several current non-goals clash with the new direction. For each one, should it stay out of scope or come into scope this round?
   - (a) first appeals beyond the day-30 reminder
   - (b) payments in the app
   - (c) state and municipal public authorities
   - (d) an operator mode for CSC, NGO or legal-aid staff
   - (e) a business-model section in the deck
2. Today every case RTI uses the same four questions (D-1): status, officers, time limit, action on delay. For a claim that was rejected, should the RTI ask different questions, such as the reasons for rejection, the rule relied on and who decided? If yes, (a) will you give the wording, or (b) may I draft it, with you reviewing?
3. Problem 4: answering "No" to the number is allowed today by design (D-44), and the draft goes ahead after three rounds. What should happen now when there is no number?
   - (a) Block the draft until a number is given.
   - (b) Ask for other identifiers instead. If so, which ones for a passport? For example: file number, date of application, Passport Seva Kendra, date of birth.
   - (c) Keep allowing it, but warn that the office may not find the case.
   - Should this apply only to passport, or to every case?
4. Problem 2: the README already lists as known limitations that the PF draft goes to EPFO's central CPIO (the officer who answers RTIs), not the regional office, and leaves out the office and amount. Should the PF draft now go to the regional office the user names, such as EPFO Pune? If yes, who supplies the regional office names and addresses: (a) you, (b) I research them for you to check, or (c) take the office name only, with no address?
5. Problem 1 ("Lucknow Nagar Nigam" roads): which do you want?
   - (a) Spot a state or municipal body in the story and stop at once with the existing "Jawab covers central bodies only" message, before asking about the office.
   - (b) Actually help with state and municipal cases, for example by pointing to a state grievance portal.
   - Also, does this apply to the "I want information" path, the "My application is stuck" path, or both?

**B. The repositioning ("Grievance help, then fix")**

6. What does the repositioning change in the app this round?
   - (a) Wording only: home screen, README and deck now say "get your stuck case resolved", and the app still only drafts RTIs.
   - (b) Also new outputs, such as grievance text for the EPFO grievance portal, grievance text for CPGRAMS, or a first-appeal draft.
   - If (b), which of those are must-haves this round?
7. If there is more than one lever, should the app (a) recommend an order, for example grievance first, then RTI if there is no reply within N days, then first appeal, or (b) let the user pick? If (a), what is the order and what is N?
8. "Start with PF claims": which do you want?
   - (a) Only PF gets the new grievance help this round. The other seven cases and the "I want information" path stay as they are.
   - (b) The other cases are removed or hidden.
   - (c) Something else.
9. Revenue (a flat fee well below what PF consultants charge, or selling to CSCs, NGOs and legal-aid desks):
   - (a) Is it only a slide in the deck, or does anything change in the app?
   - (b) Is there a price figure, and a consultant-fee figure to compare it with?
   - (c) Do you have a source for the consultant fees, or should I mark them unverified?
10. Who is the target user this round? (a) The citizen alone, as now, or (b) also a CSC, NGO or legal-aid operator filing for someone else.
11. The EPFO grievance portal's form fields and text limits, and CPGRAMS's limits, are not in research.md. May I research them and mark them unverified until you check them? Or will you supply them?

**C. Fixes 2 to 4 and 6**

12. Please send the exact inputs from the 7 Dec walkthrough: the story text for problems 1, 2 and 4, every correction phrase tried, the language chosen, the device and browser, and whether the live app was in AI mode (Claude key set) or no-key mode. These are needed to reproduce each problem before fixing it.
13. Must fixes 2, 3 and 4 work (a) in both no-key rule mode and Claude mode, or (b) only in Claude mode, as on the live link?
14. Problem 2 (rejected PF claim): which facts must the draft keep from the story? Proposed list: UAN as its own field (separate from the claim number), claim status (rejected or pending, and how many times), regional office, amount. Anything else, such as the form type (Form 19, 10C or 31) or the rejection date? Which of these should the app ask about in follow-ups when they are missing?
15. Problem 4 ("police verification done" was dropped): should the draft keep (a) only a set list of status facts for each case (please give or approve the list), or (b) any progress step the user says, quoted in his own words?
16. Problem 3: which corrections in everyday words must work? Please confirm or add to this list:
    - "that number is my UAN, not the claim number"
    - "remove the claim number"
    - "it was rejected, not pending"
    - change the office
    - change the amount
    - change the date
    - (anything else?)
    Should they work in Hindi, Hinglish and English, or English only?
17. Problem 6, step 6: when should step 6 (Reminder) become active? (a) As soon as the output screen shows, or (b) only after the .ics file is downloaded.
18. Problem 6, step 1 height: what is the target? (a) The microphone button is visible without scrolling on a 375 x 667 screen, (b) the same on 375 x 812, or (c) a maximum total height in px.
19. Problem 6, railways: how should the single railway zone be chosen?
    - (a) Ask the user which zone.
    - (b) Work it out from a place he names, using a zone list I research and you check.
    - (c) Something else.
20. Problem 6, changing the office without Start again: should it work (a) by voice correction, (b) by a tap button, or (c) both? And on which screens: read-back, output, or both?

**D. Constraints, delivery and success**

21. Does "keep Claude usage low (Pro plan)" mean (a) the Claude Code sessions used to build this, (b) the app's Claude API calls on the live link, or (c) both? If not everything fits, what is dropped first: the repositioning, or particular fixes (give an order)?
22. The final-round brief has not arrived. What is the date and time by which this must be live? Should work (a) start now, or (b) wait for the brief?
23. Which deliverables are in scope this round? (a) Live link redeploy, (b) README, (c) deck, (d) a new demo video, (e) tests only.
24. How will success be measured this round?
    - (a) Re-running the 7 Dec walkthrough with every problem gone.
    - (b) The 5-person user test (D-11), with what pass mark?
    - (c) Something else, such as a PF case actually resolved.

Problem 5 (the Send button moves about 48 px when read-aloud ends) has no gap: the Send button must not move when read-aloud ends.
