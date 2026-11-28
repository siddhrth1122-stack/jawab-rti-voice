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
    'अब: नीचे का बटन दबाकर रखें और बोलें। बात पूरी होने पर छोड़ दें।',
    'Now: press and hold the button below and speak. Release it when you finish.',
    'कुछ और जानकारी चाहिए', 'A few more details needed',
    'RTI पूरा करने के लिए Jawab को ये बातें चाहिए।', 'Jawab needs these facts to complete the RTI.',
    'अब: बटन दबाकर रखें और जवाब बोलें।', 'Now: press and hold the button and say your answer.',
    'अपना RTI जाँचिए', 'Check your RTI',
    'Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है।', 'Jawab made this draft from what you said.',
    "अब: सही हो तो बटन दबाकर 'ठीक है' बोलें। कुछ बदलना हो तो बटन दबाकर बताइए, जैसे 'नंबर बदलो'।",
    "Now: if it is right, hold the button and say 'theek hai'. To change something, hold the button and say it, for example 'number badlo'.",
    'आपका RTI ड्राफ़्ट', 'Your RTI draft',
    'नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं।',
    'Below are the RTI text, where it goes and the steps to file it.',
    'अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें।',
    'Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder.',
    'हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं।',
    'Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder.',
    'यह RTI अभी नहीं बन सकता', 'This RTI cannot be made yet',
    "अब: 'फिर से शुरू करें' दबाइए।", "Now: press 'Start again'.",
    "अब: ब्राउज़र में माइक की अनुमति दें, फिर 'फिर कोशिश करें' दबाइए।",
    "Now: allow the microphone in your browser, then press 'Try again'.",
    'अब: यह पेज Chrome में खोलें।', 'Now: open this page in Chrome.',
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
  assert.deepEqual(out.summary[0].lines, ['पीएफ / ईपीएस पेंशन', 'PF / EPS pension']);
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
