// 29 Nov change, P1 (assumptions.md "29 Nov change: plan", C): AC-82 to AC-92, AC-96, and the changed ACs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import {
  newSession, handleTranscript, setHasNumber, dontHave, dontHaveButtons, casePanel, caseButtons, pickCase, acceptDraft,
} from '../public/engine/dialogue.js';
import { S, FRAMES, QUESTIONS, CHECK_NAMES } from '../public/engine/strings.js';
import { renderDraft, readyCheck, buildOutput, rtiOnlineBadChars } from '../public/engine/template.js';
import { loadLang, saveLang } from '../public/engine/storage.js';
import { CASE_IDS } from '../public/engine/authorities.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const PF_STORY = 'Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi';
const ALLOWED = /^[A-Za-z0-9,.\-_()/@:&?\\% \n]*$/;

async function run(lines, first = newSession(), opts = {}) {
  let session = first;
  const views = [];
  for (const line of lines) {
    const r = await handleTranscript(session, line, opts);
    session = r.session;
    views.push(r.view);
  }
  return { session, view: views.at(-1), views };
}

function fakeStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const throwing = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };

// ---- D-48 ----

test("D-48: English question 3 has no apostrophe (strings.js:330 'citizen's')", () => {
  assert.equal(QUESTIONS.en[3], 'The time limit prescribed for this service under your Citizens Charter or the applicable rules, with a copy of the relevant page.');
  const d = renderDraft({ ...newSession(), case_id: 'passport' });
  assert.ok(!d.en.includes("'"));
  assert.ok(d.en.includes('Citizens Charter'));
});

test('AC-89 guard: every row gives an English text inside the RTI Online set', () => {
  for (const id of CASE_IDS) {
    const d = renderDraft({ ...newSession(), case_id: id, number: '12345', date: { day: 12, month: 3, year: 2026 } });
    assert.match(d.en, ALLOWED, id);
  }
});

test('AC-89: Devanagari details and digits give a safe English text; the Hindi block keeps them', () => {
  const details = { name: 'रमेश कुमार', address: 'मकान १२, गांधी नगर, जयपुर', phone: '9876543210' };
  const s = { ...newSession(), case_id: 'pf', number: '१२३४५', accepted: true };
  const o = buildOutput(s, details);
  assert.match(o.en, ALLOWED);
  assert.ok(o.en.includes('Citizens Charter'));
  assert.ok(o.en.includes('12345'));
  assert.ok(!o.en.includes('Name:') && !o.en.includes('Address:'));
  assert.ok(o.en.includes('Mobile: 9876543210'));
  assert.ok(o.hi.includes('नाम: रमेश कुमार') && o.hi.includes('पता: मकान १२, गांधी नगर, जयपुर'));
  assert.deepEqual(o.leftOut, [
    {
      hi: "आपके नाम में ऐसे अक्षर हैं जो RTI Online नहीं लेता, इसलिए यह अंग्रेज़ी टेक्स्ट में नहीं जोड़ा गया। RTI Online के फ़ॉर्म में इसे अलग से भरें, या 'मेरी जानकारी' में इसे अंग्रेज़ी अक्षरों में लिखें।",
      en: 'Your name has characters RTI Online does not accept, so it was left out of the English text. Fill it in the RTI Online form, or type it in English letters in My details.',
    },
    {
      hi: "आपके पता में ऐसे अक्षर हैं जो RTI Online नहीं लेता, इसलिए यह अंग्रेज़ी टेक्स्ट में नहीं जोड़ा गया। RTI Online के फ़ॉर्म में इसे अलग से भरें, या 'मेरी जानकारी' में इसे अंग्रेज़ी अक्षरों में लिखें।",
      en: 'Your address has characters RTI Online does not accept, so it was left out of the English text. Fill it in the RTI Online form, or type it in English letters in My details.',
    },
  ]);
  assert.equal(o.ready, true);
});

test('AC-66 (29 Nov): with no English applicant line left, the whole English block is left out', () => {
  const s = { ...newSession(), case_id: 'pf', accepted: true };
  const o = buildOutput(s, { name: 'रमेश', address: null, phone: null });
  assert.ok(!o.en.includes('Yours faithfully,'));
  assert.ok(o.hi.includes('भवदीय,'));
  const latin = buildOutput(s, { name: 'Ramesh Kumar', address: null, phone: null });
  assert.ok(latin.en.endsWith('Yours faithfully,\nApplicant:\nName: Ramesh Kumar'));
  assert.deepEqual(latin.leftOut, []);
});

test('AC-91, AC-29: check 6 fails on "#" in the English text and lists it; Hindi never affects it', () => {
  assert.deepEqual(rtiOnlineBadChars('A#b#c$ ok'), ['#', '$']);
  assert.deepEqual(rtiOnlineBadChars('हिंदी'), ['ह', 'ि', 'ं', 'द', 'ी']);
  const s = { ...newSession(), case_id: 'passport', number: 'AB#123', accepted: true };
  assert.deepEqual(readyCheck(s).failed, [6]);
  const o = buildOutput(s);
  assert.equal(o.ready, false);
  assert.deepEqual(CHECK_NAMES[6], { hi: 'RTI Online के अक्षर', en: 'RTI Online characters' });
  assert.deepEqual(o.failedChecks, [{ hi: 'RTI Online के अक्षर', en: 'RTI Online characters #' }]);
  assert.deepEqual(o.charsLine, {
    hi: 'RTI Online पर पेस्ट करने के बाद ये अक्षर वहीं बदलें: #',
    en: 'After pasting on RTI Online, change these characters there: #',
  });
  const ok = buildOutput({ ...s, number: '123456' });
  assert.equal(ok.ready, true); // the Hindi text is full of Devanagari, and check 6 still passes
  assert.equal(ok.charsLine, null);
});

test('AC-28 (29 Nov): the eight D-48 filing steps, word for word', () => {
  const steps = buildOutput({ ...newSession(), case_id: 'passport' }).steps;
  assert.deepEqual(steps, [
    { hi: 'rtionline.gov.in खोलें और "Submit Request" चुनें।', en: 'Open rtionline.gov.in and choose "Submit Request".' },
    { hi: 'दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें।', en: 'Read the guidelines, tick the box to accept them, and continue.' },
    { hi: 'अपना ईमेल आईडी (ज़रूरी), मोबाइल नंबर और स्क्रीन पर दिखा सुरक्षा कोड भरें, फिर ईमेल पर आया OTP डालें।', en: 'Enter your email ID (required), mobile number and the security code shown, then enter the OTP sent to your email.' },
    { hi: 'मंत्रालय/विभाग "Ministry of External Affairs" चुनें, फिर लोक प्राधिकरण "MEA - Consular, Passport & Visa Division (CPV)" चुनें।', en: 'Choose the Ministry/Department "Ministry of External Affairs", then the Public Authority "MEA - Consular, Passport & Visa Division (CPV)".' },
    { hi: 'अपना नाम, पता, पिन कोड, नागरिकता और BPL हाँ/नहीं भरें।', en: 'Enter your name, address, PIN code, citizenship and whether you are BPL.' },
    { hi: 'कॉपी किया हुआ अंग्रेज़ी RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। हिंदी टेक्स्ट वहाँ पेस्ट न करें।', en: 'Paste the copied English RTI text into the request text box. Do not paste the Hindi text there.' },
    { hi: '₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें।', en: 'Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.' },
    { hi: 'सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है।', en: 'Submit, and note the registration number shown. Confirmation also comes by email and SMS.' },
  ]);
});

test('AC-90, AC-23: English text and copy first, each text under its D-48 line, on S3 and S6', async () => {
  const html = await read('public/index.html');
  assert.deepEqual(S.pasteEnglishLine, { hi: 'RTI Online पर यही अंग्रेज़ी टेक्स्ट पेस्ट करें।', en: 'Paste this English text on RTI Online.' });
  assert.deepEqual(S.hindiPostLine, {
    hi: 'हिंदी टेक्स्ट सिर्फ़ डाक से भेजने या प्रिंट करने के लिए है। RTI Online हिंदी अक्षर नहीं लेता।',
    en: 'The Hindi text is for sending by post or printing only. RTI Online does not accept Hindi letters.',
  });
  for (const [pre, sec] of [['', 's3'], ['e-', 's6']]) {
    const s = html.slice(html.indexOf(`<section id="${sec}"`), html.indexOf('</section>', html.indexOf(`<section id="${sec}"`)));
    const at = (needle) => { const i = s.indexOf(needle); assert.ok(i >= 0, `${sec} ${needle}`); return i; };
    const en = [at(`id="${pre}text-en"`), at(`id="${pre}copy-en"`)];
    if (sec === 's3') en.reverse(); // D-70 E, AC-138: on S3 the English copy button sits above the folded text
    const order = [at('data-pair="pasteEnglishLine"'), ...en,
      at('data-pair="hindiPostLine"'), at(`id="${pre}text-hi"`), at(`id="${pre}copy-hi"`)];
    assert.deepEqual([...order].sort((a, b) => a - b), order, sec);
  }
});

test('AC-89: the details screen shows the D-48 English-letters line', async () => {
  assert.deepEqual(S.detailsEnglishLine, {
    hi: "RTI Online के लिए नाम और पता अंग्रेज़ी अक्षरों में दें: 'English' चुनकर बोलिए या अंग्रेज़ी में लिखिए।",
    en: 'For RTI Online, give your name and address in English letters: choose English and speak, or type in English.',
  });
  const html = await read('public/index.html');
  const s4 = html.slice(html.indexOf('<section id="s4"'), html.indexOf('<section id="s5"'));
  assert.ok(s4.indexOf('data-pair="detailsExplain"') < s4.indexOf('data-pair="detailsEnglishLine"'));
});

// ---- D-42 language ----

test('AC-82: speaking language wording, and the choice kept in this browser', async () => {
  assert.deepEqual(S.langLabel, { hi: 'बोलने की भाषा', en: 'Speaking language' });
  assert.deepEqual(S.langHi, { hi: 'हिंदी', en: 'Hindi' });
  assert.deepEqual(S.langEn, { hi: 'English', en: 'English or Hinglish' });
  const st = fakeStore();
  assert.equal(loadLang(st), null);
  assert.equal(saveLang('en', st), true);
  assert.equal(st.m.get('jawab.lang'), 'en');
  assert.equal(loadLang(st), 'en');
  assert.equal(saveLang('hi', st), true);
  assert.equal(loadLang(st), 'hi');
  st.m.set('jawab.lang', 'ta');
  assert.equal(loadLang(st), null);
  assert.equal(loadLang(throwing), null);
  assert.equal(saveLang('en', throwing), false);
  const app = await read('public/app.js');
  assert.ok(!app.includes("rec.lang = 'hi-IN'"), 'recognition lang follows the choice');
  assert.match(app, /'en-IN'/);
});

// ---- D-43 tap to talk ----

test('AC-83, AC-84: D-43 labels and reissued lines, word for word', () => {
  assert.deepEqual(S.holdReady, { hi: 'दबाइए और बोलिए', en: 'Tap and speak' });
  assert.deepEqual(S.holdListening, { hi: 'बोलिए… रोकने के लिए फिर दबाइए', en: 'Listening… tap again to stop' });
  assert.deepEqual(S.holdSpeaking, { hi: 'बोल रहा हूँ… जवाब के लिए दबाइए', en: 'Speaking… tap to reply' });
  assert.deepEqual(S.holdWorking, { hi: 'सोच रहा हूँ…', en: 'Working…' });
  assert.deepEqual(S.nextSetup, { hi: 'अब: पहले ऊपर दिए विकल्प चुनिए।', en: 'Now: first choose the options above.' });
  assert.deepEqual(FRAMES.main.next, {
    hi: 'अब: बटन दबाइए और अपनी बात बोलिए, फिर रोकने के लिए दोबारा दबाइए। या नीचे लिखिए।',
    en: 'Now: tap the button and tell your story, then tap again to stop. Or type it below.',
  });
  assert.deepEqual(FRAMES.followup.next, {
    hi: "अब: बटन दबाकर जवाब बोलिए या लिखिए। जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए।",
    en: "Now: tap the button and say your answer, or type it. For anything you don't have, tap its 'don't have' button.",
  });
  assert.deepEqual(FRAMES.readback.next, {
    hi: "अब: सही हो तो बटन दबाकर 'ठीक है' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'नंबर बदलो'।",
    en: "Now: if it is right, tap the button and say 'theek hai', or type it. To change something, say or type it, for example 'number badlo'.",
  });
  assert.deepEqual(S.nextMic, {
    hi: "अब: ब्राउज़र में माइक की अनुमति दें और 'फिर कोशिश करें' दबाइए, या नीचे लिखिए।",
    en: "Now: allow the microphone in your browser and press 'Try again', or type below.",
  });
  assert.deepEqual(S.nextNoStt, { hi: 'अब: यह पेज Chrome में खोलें, या नीचे लिखिए।', en: 'Now: open this page in Chrome, or type below.' });
  assert.deepEqual(S.strip1, { hi: 'बटन दबाइए और अपनी समस्या बोलिए, या लिखिए।', en: 'Tap the button and tell your problem, or type it.' });
  assert.deepEqual(S.detailsNext, { hi: "अब: बटन दबाकर बोलिए या लिखिए, या 'छोड़ें' दबाइए।", en: "Now: tap the button and speak or type, or press 'Skip'." });
});

async function servedFiles(dir = 'public') {
  const out = [];
  for (const e of await readdir(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...await servedFiles(p));
    else out.push(p);
  }
  return out;
}

test('AC-84: no served file has the hold wording', async () => {
  const banned = ['Hold and speak', 'release to stop', 'hold to reply', 'press and hold', 'दबाकर रखें'];
  for (const f of await servedFiles()) {
    const text = (await read(f)).toLowerCase();
    for (const b of banned) assert.ok(!text.includes(b.toLowerCase()), `${f}: ${b}`);
  }
});

// ---- D-44 number question ----

test('AC-85: the number question wording; nothing chosen on a new session', () => {
  assert.deepEqual(S.numberQuestion, { hi: 'क्या आपके पास आवेदन या रेफ़रेंस नंबर है?', en: 'Do you have an application or reference number?' });
  assert.deepEqual(S.numberYes, { hi: 'हाँ, है', en: 'Yes' });
  assert.deepEqual(S.numberNo, { hi: 'नहीं है', en: 'No' });
  assert.equal(newSession().has_number, null);
  const yes = setHasNumber(newSession(), 'yes');
  assert.equal(yes.has_number, 'yes');
  assert.deepEqual(yes.not_given, []);
  const no = setHasNumber(yes, 'no');
  assert.deepEqual(no.not_given, ['number']);
  assert.deepEqual(setHasNumber(no, 'yes').not_given, []);
});

test('AC-86: the "No" path', async () => {
  const no = setHasNumber(newSession(), 'no');
  const { session, view } = await run([PF_STORY], no);
  assert.equal(session.phase, 'followup');
  assert.deepEqual(session.last_asked, ['date']);
  assert.deepEqual(view.promptPairs[0], { hi: 'कृपया बताइए, आपने आवेदन किस तारीख़ को किया था?', en: 'Please tell me the date you applied.' });
  let r = await handleTranscript(session, '12 March 2026 ko aavedan kiya tha, number 55555');
  assert.deepEqual(r.session.date, { day: 12, month: 3, year: 2026 });
  assert.equal(r.session.number, null);
  // AC-167: after the date, the UAN and EPFO office prompts are shown (AC-154)
  assert.deepEqual(r.view.promptPairs[0], S.identifierPrompts.pf_uan);
  r = dontHave(r.session, 'identifier');
  assert.deepEqual(r.view.promptPairs[0], S.identifierPrompts.pf_office);
  r = dontHave(r.session, 'identifier');
  assert.equal(r.session.phase, 'readback');
  const out = buildOutput({ ...r.session, accepted: true });
  for (const t of [out.hi, out.en]) assert.ok(!t.includes('55555') && !t.includes('संख्या') && !t.includes('number:'));
  assert.equal(out.summary[2].notGiven, false); // D-53 (29 Nov walkthrough)
  assert.deepEqual(out.summary[2].lines, ['नहीं है', "Don't have one"]);
  const fix = await handleTranscript(r.session, 'number badlo, number hai 12345');
  assert.equal(fix.session.number, '12345');
  const fixed = buildOutput({ ...fix.session, accepted: true });
  assert.ok(fixed.hi.includes('12345') && fixed.en.includes('12345'));
});

// ---- D-45 don't-have buttons ----

test("AC-87: don't-have buttons for the number and the date", async () => {
  const { session } = await run([PF_STORY], setHasNumber(newSession(), 'yes'));
  assert.deepEqual(dontHaveButtons(session), [
    { fact: 'number', pair: { hi: 'मेरे पास क्लेम आईडी नहीं है', en: "I don't have the claim ID" } },
    { fact: 'date', pair: { hi: 'मुझे तारीख़ याद नहीं', en: "I don't remember the date" } },
  ]);
  const one = dontHave(session, 'number');
  assert.equal(one.view, null);
  assert.deepEqual(dontHaveButtons(one.session).map((b) => b.fact), ['date']);
  assert.deepEqual(one.session.answers, ['मेरे पास क्लेम आईडी नहीं है / I don\'t have the claim ID']);
  let two = dontHave(one.session, 'date');
  // AC-167: after both buttons, the UAN and EPFO office prompts come before read-back
  assert.deepEqual(two.view.promptPairs[0], S.identifierPrompts.pf_uan);
  two = dontHave(dontHave(two.session, 'identifier').session, 'identifier');
  assert.equal(two.session.phase, 'readback');
  assert.equal(two.view.screen, 'main');
  assert.equal(two.session.rounds_used, 1);
  const done = await handleTranscript(two.session, 'theek hai');
  assert.equal(done.view.output.ready, true);
  assert.deepEqual(done.view.output.notGiven, { hi: 'नहीं बताया गया: क्लेम आईडी, आवेदन की तारीख़', en: 'Not given: claim ID, date applied' });
  // Tamil answer: the D-7f message, and both buttons are still shown.
  const ta = await handleTranscript(session, 'எனக்கு தெரியாது');
  assert.deepEqual(ta.view.promptPairs, [S.otherLanguage]);
  assert.deepEqual(dontHaveButtons(ta.session).map((b) => b.fact), ['number', 'date']);
  assert.deepEqual(ta.view.repeatPairs, session.last_prompt);
});

test("AC-87: the pension round shows the don't-have buttons with the generic label", async () => {
  const { session } = await run(['meri pension teen mahine se nahi aayi'], setHasNumber(newSession(), 'yes'));
  assert.equal(session.pending_special, 'pension');
  assert.deepEqual(dontHaveButtons(session), [
    { fact: 'number', pair: { hi: 'मेरे पास आवेदन या क्लेम नंबर नहीं है', en: "I don't have the application or claim number" } },
    { fact: 'date', pair: { hi: 'मुझे तारीख़ याद नहीं', en: "I don't remember the date" } },
  ]);
  const both = dontHave(dontHave(session, 'number').session, 'date');
  assert.equal(both.view, null); // the case is still needed
  assert.deepEqual(dontHaveButtons(both.session), []);
});

// ---- D-46 typing ----

test('AC-88: type box wording; typed text is handled like a transcript', async () => {
  assert.deepEqual(S.typeLabel, { hi: 'या यहाँ लिखिए', en: 'Or type here' });
  assert.deepEqual(S.send, { hi: 'भेजें', en: 'Send' });
  const yes = setHasNumber(newSession(), 'yes');
  assert.deepEqual((await run(['passport'], yes)).view.promptPairs, [S.notHeard]);
  assert.deepEqual((await run(['என் பாஸ்போர்ட் விண்ணப்பம்'], yes)).view.promptPairs, [S.otherLanguage]);
  const r = await run(['My passport application has been stuck since March', 'pata nahi', 'pata nahi', 'theek hai'], yes); // AC-167: "pata nahi" at the PSK prompt
  assert.equal(r.view.screen, 'output');
  const app = await read('public/app.js');
  const typed = app.slice(app.indexOf('function onTyped'), app.indexOf('\n}\n', app.indexOf('function onTyped')));
  assert.ok(typed.includes('onDetailsTranscript('), 'typed details answers stay in the browser (AC-69)');
  assert.ok(typed.indexOf('onDetailsTranscript(') < typed.indexOf('handleText('));
  assert.ok(!typed.includes('handleTranscript('));
});

// ---- D-47 panel ----

test('AC-92: "Your case so far" rows follow each answer', async () => {
  assert.deepEqual(S.panelHeading, { hi: 'आपका मामला अब तक', en: 'Your case so far' });
  const { session } = await run([PF_STORY], setHasNumber(newSession(), 'yes'));
  const rows = casePanel(session);
  assert.deepEqual(rows.map((r) => r.label), [
    { hi: 'नंबर है?', en: 'Have a number?' },
    { hi: 'आपकी बात', en: 'Your story' },
    { hi: 'मामला', en: 'Case' },
    { hi: 'क्लेम आईडी', en: 'claim ID' },
    { hi: 'आवेदन की तारीख़', en: 'Date applied' },
    { hi: 'आपके जवाब', en: 'Your answers' },
  ]);
  assert.deepEqual(rows[0].value, { pair: { hi: 'हाँ', en: 'Yes' } });
  assert.deepEqual(rows[1].value, { text: PF_STORY });
  assert.deepEqual(rows[2].value, { pair: { hi: 'पीएफ / पेंशन (EPFO)', en: 'PF or pension (EPFO)' }, chip: null });
  assert.deepEqual(rows[3].value, { pair: { hi: 'अभी बाकी', en: 'Still needed' }, chip: 'needed' });
  assert.deepEqual(rows[5].value, { list: [] });
  const r = await handleTranscript(session, 'claim id 123456789 hai, tareekh pata nahi');
  const after = casePanel(r.session);
  assert.deepEqual(after[3].value, { text: '123456789' });
  assert.deepEqual(after[4].value, { pair: { hi: 'नहीं बताया गया', en: 'Not given' }, chip: 'notgiven' });
  assert.deepEqual(after[5].value, { list: ['claim id 123456789 hai, tareekh pata nahi'] });
  const generic = casePanel((await run(['meri pension teen mahine se nahi aayi'], setHasNumber(newSession(), 'no'))).session);
  assert.deepEqual(generic[0].value, { pair: { hi: 'नहीं', en: 'No' } });
  assert.deepEqual(generic[2].value, { pair: { hi: 'अभी बाकी', en: 'Still needed' }, chip: 'needed' });
  assert.deepEqual(generic[3].label, { hi: 'आवेदन या क्लेम नंबर', en: 'application or claim number' });
  assert.deepEqual(generic[3].value, { pair: { hi: 'नहीं है', en: "Don't have one" }, chip: null }); // D-53
  assert.deepEqual(newSession().answers, []);
});

// ---- D-50 English prompts ----

test('AC-96: with English chosen, prompts, messages and read-back are spoken in English', async () => {
  const en = { lang: 'en' };
  const yes = setHasNumber(newSession(), 'yes');
  const f = await run([PF_STORY], yes, en);
  assert.deepEqual(f.view.speak, f.view.promptPairs.map((p) => p.en));
  const nudge = await handleTranscript(f.session, '', en);
  assert.deepEqual(nudge.view.speak, [S.notHeard.en]);
  const rb = await handleTranscript(f.session, 'claim id 123456789 hai, 12 March 2026 ko', en);
  const spoken = rb.view.speak;
  assert.ok(spoken[0].startsWith('I understood: your case is PF or pension (EPFO). This RTI will go to '));
  assert.equal(spoken[1], 'Your claim ID is 123456789.');
  assert.equal(spoken[2], 'You applied on 12 March 2026.');
  assert.ok(spoken.includes('The RTI will ask these questions.'));
  assert.ok(spoken.includes(`Question 1: ${QUESTIONS.en[1]}`));
  assert.ok(spoken.includes(`Question 4: ${QUESTIONS.en[4]}`));
  assert.equal(spoken.at(-1), S.readbackCloseEn.en); // D-54
  assert.ok(spoken.every((l) => !/[ऀ-ॿ]/.test(l)));
  assert.ok(rb.view.draftEn.startsWith('To,'));
  const nd = await run(['mera ration card nahi bana'], yes, en);
  assert.deepEqual(nd.view.speak, [S.stateMatter.en]);
  // Hindi stays as before.
  const hi = await run([PF_STORY], yes);
  assert.deepEqual(hi.view.speak, hi.view.promptPairs.map((p) => p.hi));
});

// ---- AC-80 README ----

test('AC-80 (29 Nov): README says the speaking-language choice is stored in localStorage', async () => {
  const readme = await read('README.md');
  assert.match(readme, /speaking-language choice[^\n]*`localStorage`|`localStorage`[^\n]*speaking-language choice/i);
});

// ---- 29 Nov P2: AC-93 case and accept buttons (D-45), AC-95 keep-ready line (D-49) ----

const yes = () => setHasNumber(newSession(), 'yes');
const labels = (session) => caseButtons(session).map((b) => `${b.pair.hi} / ${b.pair.en}`);

test('AC-93: eight case buttons on "which department", three on the pension prompt, two on the D-7g prompt', async () => {
  const dept = (await run(['mera kaam bahut dino se atka hai koi jawab nahi'], yes())).session;
  assert.deepEqual(caseButtons(dept).map((b) => b.id), CASE_IDS);
  const pension = (await run(['meri pension teen mahine se nahi aayi'], yes())).session;
  assert.deepEqual(labels(pension), ['पीएफ / पेंशन (EPFO) / PF or pension (EPFO)', 'केंद्र सरकार की पेंशन / Central government pension',
    'एनपीएस (राष्ट्रीय पेंशन प्रणाली) / NPS (National Pension System)']);
  const two = (await run(['mera passport aur PF dono atke hain'], yes())).session;
  assert.deepEqual(caseButtons(two).map((b) => b.id), ['pf', 'passport']);
  assert.deepEqual(caseButtons((await run([PF_STORY], yes())).session), []); // the case is known
});

test('AC-93: tapping "पीएफ / पेंशन (EPFO) / PF or pension (EPFO)" gives the same next prompt as saying "PF"', async () => {
  const pension = (await run(['meri pension teen mahine se nahi aayi'], yes())).session;
  const said = await handleTranscript(pension, 'PF');
  const tapped = pickCase(pension, 'pf');
  assert.deepEqual(tapped.view.promptPairs, said.view.promptPairs);
  assert.deepEqual(tapped.view.speak, said.view.speak);
  assert.equal(tapped.session.case_id, 'pf');
  assert.equal(tapped.session.rounds_used, said.session.rounds_used);
  assert.deepEqual(tapped.session.answers, ['पीएफ / पेंशन (EPFO) / PF or pension (EPFO)']);
  assert.equal(pickCase(pension, 'passport').view, null); // not offered in this round
});

test('AC-93: "ठीक है, आगे बढ़ें / Looks right, continue" goes to the output screen and check 2 passes', async () => {
  assert.deepEqual(S.acceptButton, { hi: 'ठीक है, आगे बढ़ें', en: 'Looks right, continue' });
  const { session } = await run([PF_STORY, '12345 aur 5 march 2026'], yes());
  assert.equal(session.phase, 'readback');
  const r = acceptDraft(session);
  assert.equal(r.view.screen, 'output');
  assert.equal(r.session.accepted, true);
  assert.equal(r.view.output.ready, true);
  assert.ok(!readyCheck(r.session).failed.includes(2));
  assert.ok(readyCheck(session).failed.includes(2));
  assert.equal(acceptDraft(newSession()).view, null); // only in read-back
  const html = await read('public/index.html');
  assert.ok(html.indexOf('id="accept"') < html.indexOf('id="transcript"')); // D-70 D, AC-137: under the read-back sentences
  assert.ok(html.indexOf('id="case-buttons"') < html.indexOf('id="dont-have"'));
});

test('AC-95: the D-49 keep-ready line, word for word, directly above the filing steps', async () => {
  assert.deepEqual(S.keepReady, {
    hi: 'शुरू करने से पहले तैयार रखें: ईमेल आईडी (OTP के लिए), मोबाइल नंबर, पिन कोड, और BPL हों तो BPL कार्ड की PDF।',
    en: 'Before you start, keep ready: your email ID (for the OTP), mobile number, PIN code, and a PDF of your BPL card if you are BPL.',
  });
  const html = await read('public/index.html');
  assert.match(html, /<div data-pair="keepReady"><\/div>\s*<ol id="steps"/);
});
