// 28 Nov priority 1 rework: AC-51 to AC-60, and known issue K2 (assumptions.md "28 Nov change: plan", T1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newSession, handleTranscript, trackerStep, trackerSegments } from '../public/engine/dialogue.js';
import { isAccept } from '../public/engine/extract.js';
import { S, STEP_NAMES, trackerText } from '../public/engine/strings.js';
import { buildOutput, formatDate } from '../public/engine/template.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

const PF_STORY = 'Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi';
const READY = [PF_STORY, 'claim id 123456789 hai', '12 March 2026 ko'];

async function run(lines, opts = {}) {
  let session = newSession();
  const views = [];
  for (const line of lines) {
    const r = await handleTranscript(session, line, opts);
    session = r.session;
    views.push(r.view);
  }
  return { session, view: views.at(-1), views };
}

test("D-2: 'बिल्कुल नहीं' is not an accept", async () => {
  for (const t of ['बिल्कुल नहीं', 'bilkul nahi', 'theek hai nahi']) assert.equal(isAccept(t), false, t);
  const { session } = await run(READY);
  const r = await handleTranscript(session, 'बिल्कुल नहीं');
  assert.equal(r.view.screen, 'main');
  assert.deepEqual(r.view.promptPairs, [S.notUnderstood]);
});

const D36_NAMES = [
  ['बोलिए', 'Speak'], ['सवालों के जवाब', 'Answer questions'], ['ड्राफ़्ट जाँचिए', 'Check the draft'],
  ['स्वीकार या सुधार', 'Accept or correct'], ['कॉपी और फ़ाइल', 'Copy and file'], ['रिमाइंडर', 'Reminder'],
];

test('AC-51: the tracker uses the six D-36 names, the step text, and a tick versus a number', async () => {
  const strings = await read('public/engine/strings.js');
  for (const [hi, en] of D36_NAMES) assert.ok(strings.includes(`'${hi}'`) && strings.includes(`'${en}'`), en);
  for (let n = 1; n <= 6; n += 1) {
    assert.deepEqual(STEP_NAMES[n - 1], { hi: D36_NAMES[n - 1][0], en: D36_NAMES[n - 1][1] });
    assert.deepEqual(trackerText(n), {
      hi: `चरण ${n} / 6: ${D36_NAMES[n - 1][0]}`,
      en: `Step ${n} of 6: ${D36_NAMES[n - 1][1]}`,
    });
  }
  const segs = trackerSegments(3);
  assert.deepEqual(segs.map((x) => x.state), ['done', 'done', 'current', 'upcoming', 'upcoming', 'upcoming']);
  assert.deepEqual(segs.map((x) => x.mark), ['tick', 'tick', '3', '4', '5', '6']);
  assert.ok(trackerSegments(6).every((x) => x.state === 'done' && x.mark === 'tick'));
});

test('AC-52: the tracker step follows the phase; a nudge keeps the step', async () => {
  assert.equal(trackerStep(newSession().phase), 1);
  const nudged = await run(['PF']);
  assert.equal(trackerStep(nudged.session.phase), 1);
  const pf = await run([PF_STORY]);
  assert.equal(trackerStep(pf.session.phase), 2);
  for (const story of ['meri pension teen mahine se nahi aayi', 'mera PF aur passport dono atke hain']) {
    assert.equal(trackerStep((await run([story])).session.phase), 2, story);
  }
  const d7b = await handleTranscript(pf.session, '');
  assert.deepEqual(d7b.view.promptPairs, [S.notHeard]);
  assert.equal(trackerStep(d7b.session.phase), 2);
  const d7e = await run(['mera ration card nahi bana']);
  assert.equal(d7e.view.screen, 'no_draft');
  assert.equal(trackerStep(d7e.session.phase), 2);
  const d7d = await run(['mera kaam atka hua hai', 'pata nahi', 'koi office', 'nahi maloom hai']);
  assert.equal(d7d.view.reason, 'unmatched');
  assert.equal(trackerStep(d7d.session.phase), 2);
  const rb = await run(READY);
  assert.equal(trackerStep(rb.session.phase), 3);
  const corrected = await handleTranscript(rb.session, 'number badlo, number hai 12345');
  assert.equal(trackerStep(corrected.session.phase), 3);
  const out = await handleTranscript(rb.session, 'theek hai');
  assert.equal(out.view.screen, 'output');
  assert.equal(trackerStep(out.session.phase), 5);
});

test('AC-53: every D-36 heading, explanation and next-step line, and both overrides, are word for word', async () => {
  const strings = await read('public/engine/strings.js');
  const lines = [
    'अपनी अटकी अर्ज़ी के लिए RTI बनाइए', 'Make an RTI for your stuck application',
    // Next-step lines and overrides as reissued in D-43 (AC-53, 29 Nov note).
    'अब: बटन दबाइए और अपनी बात बोलिए, फिर रोकने के लिए दोबारा दबाइए। या नीचे लिखिए।',
    'Now: tap the button and tell your story, then tap again to stop. Or type it below.',
    'कुछ और जानकारी चाहिए', 'A few more details needed',
    'RTI पूरा करने के लिए Jawab को ये बातें चाहिए।', 'Jawab needs these facts to complete the RTI.',
    "अब: बटन दबाकर जवाब बोलिए या लिखिए। जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए।",
    "Now: tap the button and say your answer, or type it. For anything you don't have, tap its 'don't have' button.",
    'अपना RTI जाँचिए', 'Check your RTI',
    'Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है।', 'Jawab made this draft from what you said.',
    "अब: सही हो तो बटन दबाकर 'ठीक है' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'नंबर बदलो'।",
    "Now: if it is right, tap the button and say 'theek hai', or type it. To change something, say or type it, for example 'number badlo'.",
    'आपका RTI ड्राफ़्ट', 'Your RTI draft',
    'नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं।',
    'Below are the RTI text, where it goes and the steps to file it.',
    'अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें।',
    'Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder.',
    'हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं।',
    'Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder.',
    'यह RTI अभी नहीं बन सकता', 'This RTI cannot be made yet',
    "अब: 'फिर से शुरू करें' दबाइए।", "Now: press 'Start again'.",
    "अब: ब्राउज़र में माइक की अनुमति दें और 'फिर कोशिश करें' दबाइए, या नीचे लिखिए।",
    "Now: allow the microphone in your browser and press 'Try again', or type below.",
    'अब: यह पेज Chrome में खोलें, या नीचे लिखिए।', 'Now: open this page in Chrome, or type below.',
  ];
  for (const l of lines) assert.ok(strings.includes(l), l);
});

const outSession = (over) => ({ ...newSession(), phase: 'output', case_id: 'pf', accepted: true, ...over });

test('AC-55: the summary card has five rows with the values used in the texts', () => {
  const date = { day: 12, month: 3, year: 2026 };
  const out = buildOutput(outSession({ number: '123456789', date }));
  assert.equal(out.summary.length, 5);
  assert.deepEqual(out.summary.map((r) => r.label), [
    { hi: 'मामला', en: 'Case' }, { hi: 'कहाँ जाएगा', en: 'Goes to' }, { hi: 'क्लेम आईडी', en: 'claim ID' },
    { hi: 'आवेदन की तारीख़', en: 'Date applied' }, { hi: 'फ़ीस', en: 'Fee' },
  ]);
  assert.deepEqual(out.summary[0].lines, ['पीएफ / पेंशन (EPFO)', 'PF or pension (EPFO)']);
  assert.deepEqual(out.summary[1].lines, [out.public_authority, out.ministry_department]);
  assert.deepEqual(out.summary[2].lines, ['123456789']);
  const d = formatDate(date);
  assert.deepEqual(out.summary[3].lines, [d.hi, d.en]);
  assert.deepEqual(out.summary[4].lines, ['₹10', 'Rs 10']);
  assert.ok(out.hi.includes('123456789') && out.en.includes('123456789'));
  assert.ok(out.hi.includes(d.hi) && out.en.includes(d.en));
  assert.ok(out.en.includes(`${out.public_authority}, ${out.ministry_department}`));
  assert.ok(out.summary.every((r) => !r.notGiven));

  const missing = buildOutput(outSession({ number: null, date: null }));
  for (const i of [2, 3]) {
    assert.equal(missing.summary[i].notGiven, true);
    assert.deepEqual(missing.summary[i].lines, ['नहीं बताया गया', 'Not given']);
  }
});

const section = (html, id) => html.split(`<section id="${id}"`)[1].split('</section>')[0];

test('AC-51: the main, no-draft and output screens each have the tracker', async () => {
  const html = await read('public/index.html');
  for (const id of ['s1', 's2', 's3']) assert.match(section(html, id), /class="tracker"/, id);
});

test('AC-54: the strip is in S1 after the D-27 container, with three items and three SVGs, and is never spoken', async () => {
  const html = await read('public/index.html');
  const s1 = section(html, 's1');
  assert.ok(s1.indexOf('id="strip"') > s1.indexOf('id="prompt-area"'));
  const strip = s1.split('id="strip"')[1].split('</ol>')[0];
  assert.equal(strip.match(/<li>/g).length, 3);
  assert.equal(strip.match(/<svg /g).length, 3);
  for (const k of ['strip1', 'strip2', 'strip3']) assert.match(strip, new RegExp(`data-pair="${k}"`));
  for (const id of ['s2', 's3']) assert.ok(!section(html, id).includes('strip'), id);
  assert.deepEqual(S.strip1, { hi: 'बटन दबाइए और अपनी समस्या बोलिए, या लिखिए।', en: 'Tap the button and tell your problem, or type it.' }); // D-43
  assert.deepEqual(S.strip2, { hi: 'Jawab के सवालों के जवाब दें।', en: "Answer Jawab's questions." });
  assert.deepEqual(S.strip3, { hi: 'RTI कॉपी करें और RTI Online पर फ़ाइल करें।', en: 'Copy the RTI and file it on RTI Online.' });
  const stripLines = [S.strip1, S.strip2, S.strip3].flatMap((p) => [p.hi, p.en]);
  const { views } = await run([...READY, 'number badlo, number hai 12345', 'kuch aur baat', 'theek hai']);
  for (const v of views) for (const line of v.speak || []) assert.ok(!stripLines.includes(line), line);
});

const D35 = {
  '--bg': '#FFF8F0', '--surface': '#FFFFFF', '--border': '#E5E7EB', '--text': '#1F2937', '--text-muted': '#4B5563',
  '--on-color': '#FFFFFF', '--primary': '#C2410C', '--info': '#1E3A8A', '--speaking': '#6D28D9', '--thinking': '#4B5563',
  '--disabled': '#E5E7EB', '--disabled-text': '#4B5563', '--success': '#047857', '--warning': '#92400E',
  '--warning-fill': '#FEF3C7', '--error': '#B91C1C', '--error-fill': '#FEE2E2',
};

test('AC-56: the stylesheet defines every D-35 property and uses each role as stated', async () => {
  const css = await read('public/styles.css');
  const root = css.split(':root {')[1].split('}')[0];
  for (const [prop, value] of Object.entries(D35)) assert.match(root, new RegExp(`${prop}: ${value};`), prop);
  const rule = (sel) => {
    const i = css.indexOf(`${sel} {`);
    assert.ok(i >= 0, sel);
    return css.slice(i, css.indexOf('}', i));
  };
  for (const [state, prop] of [['ready', '--primary'], ['listening', '--info'], ['working', '--thinking'],
    ['speaking', '--speaking'], ['disabled', '--disabled']]) {
    assert.match(rule(`.hold[data-state="${state}"]`), new RegExp(`background: var\\(${prop}\\)`), state);
  }
  assert.match(rule('.status.yes .hi, .status.yes .en'), /color: var\(--success\)/);
  assert.match(rule('.status.no .hi, .status.no .en'), /color: var\(--warning\)/);
  assert.match(rule('#summary-rows .chip .hi, #summary-rows .chip .en'), /color: var\(--warning\)/);
  assert.match(rule('#summary-rows .chip'), /background: var\(--warning-fill\)/);
  assert.match(rule('.warning .hi, .warning .en'), /color: var\(--warning\)/);
  assert.match(rule('.message .plain, .message .hi, .message .en'), /color: var\(--error\)/);
  assert.match(rule('.message'), /background: var\(--error-fill\)/);
  for (const old of ['--accent', '--line', '--disabled-bg']) assert.ok(!css.includes(old), old);
  // D-17 labels stay with every state.
  const app = await read('public/app.js');
  assert.match(app, /ready: S\.holdReady, listening: S\.holdListening, working: S\.holdWorking, speaking: S\.holdSpeaking, disabled: S\.holdReady/);
});

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test('AC-57 (partial): every D-35 text and background pair in design §3.1 reaches 4.5:1', () => {
  const pairs = [
    ['--text', '--bg'], ['--text', '--surface'], ['--text-muted', '--bg'], ['--text-muted', '--surface'],
    ['--on-color', '--primary'], ['--on-color', '--info'], ['--info', '--bg'], ['--info', '--surface'],
    ['--on-color', '--speaking'], ['--on-color', '--thinking'], ['--disabled-text', '--disabled'],
    ['--success', '--surface'], ['--success', '--bg'], ['--on-color', '--success'], ['--warning', '--warning-fill'],
    ['--error', '--error-fill'], ['--error', '--bg'], ['--primary', '--bg'], ['--text', '--error-fill'],
    ['--text', '--warning-fill'],
  ];
  for (const [fg, bg] of pairs) {
    const r = contrast(D35[fg], D35[bg]);
    assert.ok(r >= 4.5, `${fg} on ${bg}: ${r.toFixed(2)}`);
  }
});

test('AC-59: no style, font, icon or script comes from another origin', async () => {
  const files = ['public/index.html', 'public/styles.css', 'public/app.js'];
  const { readdir } = await import('node:fs/promises');
  for (const f of await readdir(new URL('../public/engine/', import.meta.url))) files.push(`public/engine/${f}`);
  for (const f of files) {
    const src = await read(f);
    assert.doesNotMatch(src, /<link[^>]+href="(https?:)?\/\//i, f);
    assert.doesNotMatch(src, /<script[^>]+src="(https?:)?\/\//i, f);
    assert.doesNotMatch(src, /@import/i, f);
    assert.doesNotMatch(src, /url\(\s*['"]?(https?:)?\/\//i, f);
    assert.doesNotMatch(src, /@font-face/i, f);
    assert.doesNotMatch(src, /\bimport\s[^;]*from\s+['"](https?:)?\/\//, f);
    assert.doesNotMatch(src, /xmlns="https?:/, f);
  }
});
