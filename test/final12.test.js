// Final round, 12 Dec 2026 (spec §3.11, AC-146 to AC-175, Appendix T). Engine runs in both modes:
// no-key rule mode, and Claude mode through /api/llm against a local Anthropic stub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startApp, startStub, llmAdapter, transcriptOf, toolUse } from './helpers.js';
import * as dialogue from '../public/engine/dialogue.js';
import { newSession, handleTranscript, setHasNumber, acceptDraft, dontHave } from '../public/engine/dialogue.js';
import { S, QUESTIONS, followupPrompt, GRIEVANCE_PORTAL, INFO } from '../public/engine/strings.js';
import { renderDraft, buildOutput, readbackScript, grievanceText, rtiOnlineBadChars, infoQuestions } from '../public/engine/template.js';
import { readFile } from 'node:fs/promises';
import { BODY_NAMES, INFO_STOP_EXCEPTIONS } from '../public/engine/authorities.js';
import { earlyStop } from '../public/engine/extract.js';

const NOW = new Date('2026-12-13T10:00:00+05:30');

const STORY_A = 'I applied for PF withdrawal in March 2025 from the Pune office, claim for 48000 rupees, my UAN is 100234567890. It has been rejected twice without reason and now shows under process for 5 months.';
const STORY_B = 'Mere area mein road 2023 mein bani thi aur ab tak toot gayi hai. Main jaanna chahta hoon kitna paisa kharch hua, contractor kaun tha aur quality check report kya thi. Ye Lucknow nagar nigam ka kaam hai.';
const STORY_C = 'How many trains on the Delhi to Patna route ran late in 2024 and what compensation was paid to passengers';
const STORY_D = 'मैंने जनवरी में पासपोर्ट के लिए अप्लाई किया था, पुलिस वेरिफिकेशन हो गया लेकिन चार महीने से पासपोर्ट नहीं आया।';

const EXTRACT_NONE = {
  case_ids: [], pension_unspecified: false, state_matter: false, number: null, date: null,
  dont_know: [], still_missing: [], prompt_hi: '', prompt_en: '',
};
const CORRECT_NONE = { op: 'none', number: null, date: null, case_id: null, question: null };

// A Claude stub: answer(task, transcript, body) returns the tool input, or null for a plausible default.
async function claudeMode(answer = () => null) {
  const stub = await startStub((req) => {
    const body = JSON.parse(req.body);
    const name = body.tools[0].name;
    const t = transcriptOf(req.body);
    const task = name === 'record_facts' ? 'extract' : name === 'record_correction' ? 'correct' : 'questions';
    const out = answer(task, t, body);
    if (out) return toolUse(name, out);
    if (task === 'questions') return toolUse(name, { questions_en: ['What was spent?'], questions_hi: ['कितना खर्च हुआ?'], department_suggestion: 'Ministry of Housing and Urban Affairs' });
    if (task === 'correct') return toolUse(name, CORRECT_NONE);
    return toolUse(name, EXTRACT_NONE);
  });
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  return { stub, llm: llmAdapter(app.base), close: async () => { await app.close(); await stub.close(); } };
}

function start({ path = 'stuck', has = null } = {}) {
  let s = { ...newSession(), path };
  if (has) s = setHasNumber(s, has);
  return s;
}

async function run(lines, first, opts = {}) {
  let session = first;
  let view = null;
  let call = null;
  const views = [];
  for (const line of lines) {
    const r = await handleTranscript(session, line, { now: NOW, ...opts, questionsReply: call });
    if (r.questionsCall) call = r.questionsCall;
    session = r.session;
    view = r.view;
    views.push(view);
  }
  return { session, view, views };
}

// Both modes: fn(mode, opts) runs once with no LLM and once with the Claude stub.
async function bothModes(fn, answer) {
  await fn('rules', { llm: null }, null);
  const c = await claudeMode(answer);
  try {
    await fn('claude', { llm: c.llm }, c.stub);
  } finally {
    await c.close();
  }
}

// ---- Problem 1: early stop (AC-146, AC-147) ----

const assertStopped = (view, label) => {
  assert.equal(view.screen, 'no_draft', label);
  assert.equal(view.reason, 'state', label);
  assert.deepEqual(view.message, S.stateMatter, label);
  assert.deepEqual(view.note, S.statePortal, label);
};

test('AC-146: W-B, P1-1, P1-2, P1-3 stop right after the story, with no /api/llm request, in both modes', async () => {
  const rows = [
    ['W-B hi', STORY_B, { path: 'info' }, 'hi'],
    ['W-B en', STORY_B, { path: 'info' }, 'en'],
    ['P1-1', 'हमारी ग्राम पंचायत ने छह महीने से मेरे शौचालय का पैसा नहीं दिया।', { path: 'stuck', has: 'yes' }, 'hi'],
    ['P1-2', 'How much did the Indore Municipal Corporation spend on road repairs in Ward 12 in 2024?', { path: 'info' }, 'en'],
    ['P1-3', 'RTO mein driving licence ka application do mahine se atka hai', { path: 'stuck', has: 'no' }, 'en'],
  ];
  await bothModes(async (mode, opts, stub) => {
    for (const [name, story, setup, lang] of rows) {
      const before = stub ? stub.requests.length : 0;
      const { view } = await run([story], start(setup), { ...opts, lang });
      assertStopped(view, `${name} ${mode}`);
      if (stub) assert.equal(stub.requests.length, before, `${name}: no /api/llm request`);
    }
  });
});

test('AC-147: P1-N, W-D and P4-2 are not stopped, in both modes', async () => {
  await bothModes(async (mode, opts) => {
    let r = await run(['How many beds are vacant in AIIMS, a government hospital in Delhi?'], start({ path: 'info' }), { ...opts, lang: 'en' });
    assert.equal(r.view.screen, 'main', `P1-N ${mode}`);
    assert.equal(r.session.phase, 'followup', `P1-N ${mode}`);
    r = await run([STORY_D], start({ has: 'no' }), { ...opts, lang: 'hi' });
    assert.equal(r.view.screen, 'main', `W-D ${mode}`);
    r = await run(['Passport ke liye 5 March 2026 ko apply kiya tha, police verification abhi tak nahi hua, teen mahine ho gaye.'], start({ has: 'no' }), { ...opts, lang: 'en' });
    assert.equal(r.view.screen, 'main', `P4-2 ${mode}`);
  }, (task, t) => (task === 'extract' && /passport|पासपोर्ट/i.test(t) ? { ...EXTRACT_NONE, case_ids: ['passport'] } : null));
});

test('AC-147: each body name alone stops a story on both paths; each exception phrase prevents it on the information path', async () => {
  for (const name of BODY_NAMES) {
    assert.ok(earlyStop(name, 'stuck'), name);
    assert.ok(earlyStop(name, 'info'), name);
    for (const path of ['stuck', 'info']) {
      const { view } = await run([`${name} mein kaam atka hai`], start({ path, has: path === 'stuck' ? 'yes' : null }));
      assert.equal(view.reason, 'state', `${name} ${path}`);
    }
    for (const ex of INFO_STOP_EXCEPTIONS) assert.equal(earlyStop(`${name} ${ex}`, 'info'), false, `${name} + ${ex}`);
  }
  assert.equal(earlyStop('police verification of my passport', 'stuck'), false); // D-5 keyword: the central row is used
  assert.ok(earlyStop('ज़मीन का मामला', 'stuck') && earlyStop('Electricity Board', 'info'));
});

// ---- Problem 2: PF facts, text, R1-R4, status follow-up (AC-148 to AC-151) ----

const R_EN = [
  'A copy of each order or note by which my above claim was rejected, and the reasons for each rejection recorded in the file.',
  'The rule, circular or instruction relied on for each rejection, with a copy of the relevant part.',
  'The names and designations of the officers who decided each rejection.',
  'The current status of my above claim, and the date-wise progress made on it from the date of receipt to the date of your reply, including the movement of the file.',
];
const R_HI = [
  'मेरे उपरोक्त दावे को खारिज करने वाले प्रत्येक आदेश या नोट की प्रति, तथा फ़ाइल में दर्ज प्रत्येक अस्वीकृति के कारण।',
  'प्रत्येक अस्वीकृति के लिए जिस नियम, परिपत्र या निर्देश का सहारा लिया गया, उसके संबंधित अंश की प्रति सहित।',
  'प्रत्येक अस्वीकृति का निर्णय लेने वाले अधिकारियों के नाम और पदनाम।',
  'मेरे उपरोक्त दावे की वर्तमान स्थिति, तथा दावा प्राप्ति की तारीख से आपके उत्तर की तारीख तक उस पर हुई तारीख-वार प्रगति, फ़ाइल की आवाजाही सहित।',
];
const D1_EN = [1, 2, 3, 4].map((n) => QUESTIONS.en[n]);
const D1_HI = [1, 2, 3, 4].map((n) => QUESTIONS.hi[n]);
const NOT_DECIDED_EN = 'It has not been decided yet.';
const NOT_DECIDED_HI = 'इस पर अब तक निर्णय नहीं हुआ है।';
const CLAIM_ID = { hi: 'क्लेम आईडी', en: 'claim ID' };

const hasQuestions = (text, list) => list.every((q, i) => text.includes(`${i + 1}. ${q}`));
const contains = (text, parts, label) => { for (const p of parts) assert.ok(text.includes(p), `${label}: missing ${p}\n${text}`); };

// The 7 Dec live reply to story A (HANDOFF.md): the UAN as the claim number, no follow-up.
const pfClaude = (task, t) => {
  if (task !== 'extract') return null;
  if (t === STORY_A) return { ...EXTRACT_NONE, case_ids: ['pf'], number: '100234567890', date: { day: null, month: 3, year: 2025 } };
  if (t.startsWith('My EPF final settlement')) return { ...EXTRACT_NONE, case_ids: ['pf'], number: 'UPNOI00123450000012345', date: { day: 10, month: 6, year: 2025 } };
  if (t.startsWith('PF ka paisa')) return { ...EXTRACT_NONE, case_ids: ['pf'], number: '100234567890', date: { day: null, month: 8, year: 2025 }, still_missing: ['number'] };
  if (t.startsWith('मैंने जनवरी 2026')) return { ...EXTRACT_NONE, case_ids: ['pf'], number: '100987654321', date: { day: null, month: 1, year: 2026 } };
  if (t.includes('PUPUN')) return { ...EXTRACT_NONE, number: 'PUPUN00123450000098765' };
  if (t.includes('पता नहीं')) return { ...EXTRACT_NONE, dont_know: ['number'] };
  if (/PF/.test(t)) return { ...EXTRACT_NONE, case_ids: ['pf'] };
  return null;
};

test('AC-148: row W-A gives its expected result in both modes', async () => {
  await bothModes(async (mode, opts) => {
    const r = await run([STORY_A], start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(r.session.phase, 'followup', mode);
    assert.deepEqual(r.view.promptPairs[0], followupPrompt(['number'], CLAIM_ID), `${mode}: only the claim number is asked`);
    const r2 = await run(['PUPUN00123450000098765'], r.session, { ...opts, lang: 'en' });
    assert.equal(r2.session.phase, 'readback', mode);
    const out = acceptDraft(r2.session).view.output;
    contains(out.en, ['(application/claim number: PUPUN00123450000098765)', 'for Rs 48000', '(EPFO office: Pune)', 'My UAN is 100234567890.', 'It was rejected 2 times.'], `W-A ${mode}`);
    assert.equal(out.en.split('100234567890').length, 2, `${mode}: the UAN appears once`);
    assert.ok(!out.en.includes(NOT_DECIDED_EN));
    assert.ok(hasQuestions(out.en, R_EN) && hasQuestions(out.hi, R_HI), `${mode}: R1-R4`);
    contains(out.hi, ['(आवेदन/दावा संख्या: PUPUN00123450000098765)', 'राशि ₹48000', '(EPFO दफ़्तर: Pune)', 'मेरा UAN 100234567890 है।', 'यह दावा 2 बार खारिज किया गया।'], `W-A hi ${mode}`);
    assert.ok(!out.hi.includes(NOT_DECIDED_HI));
  }, pfClaude);
});

test('AC-149: rows P2-1, P2-2 and P2-3 give their expected results in both modes', async () => {
  await bothModes(async (mode, opts) => {
    // P2-1
    let r = await run(['My EPF final settlement claim for Rs 1,20,000 in Form 19 was rejected 3 times by the Noida PF office. I applied on 10 June 2025. UAN 101234567890, claim ID UPNOI00123450000012345.'], start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(r.session.phase, 'readback', `P2-1 ${mode}: no follow-up`);
    let out = acceptDraft(r.session).view.output;
    contains(out.en, ['(Form 19)', '10 June 2025', '(application/claim number: UPNOI00123450000012345)', 'for Rs 120000', '(EPFO office: Noida)', 'My UAN is 101234567890.', 'It was rejected 3 times.'], `P2-1 ${mode}`);
    assert.ok(hasQuestions(out.en, R_EN));
    // P2-2
    r = await run(['PF ka paisa nikalne ke liye August 2025 mein claim dala tha, 35000 rupaye ka. Mera UAN 1002 3456 7890 hai. Do baar reject ho gaya, koi reason nahi bataya. Delhi wale office mein hai.'], start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(r.session.phase, 'followup', `P2-2 ${mode}`);
    assert.deepEqual(r.view.promptPairs[0], followupPrompt(['number'], CLAIM_ID), `P2-2 ${mode}: only the claim number`);
    r = dontHave(r.session, 'number', { lang: 'en' });
    assert.equal(r.session.phase, 'readback', `P2-2 ${mode}: no identifier prompt`);
    out = acceptDraft(r.session).view.output;
    contains(out.en, ['August 2025', 'for Rs 35000', '(EPFO office: Delhi)', 'My UAN is 100234567890.', 'It was rejected 2 times.'], `P2-2 ${mode}`);
    assert.ok(out.notGiven && out.notGiven.en.includes('claim ID'), `P2-2 ${mode}: claim ID not given`);
    // P2-3
    r = await run(['मैंने जनवरी 2026 में पीएफ क्लेम लगाया था, तब से पेंडिंग है। पचास हज़ार रुपये का है, लखनऊ ऑफिस में। मेरा यूएएन 100987654321 है।'], start({ has: 'yes' }), { ...opts, lang: 'hi' });
    assert.equal(r.session.phase, 'followup', `P2-3 ${mode}`);
    assert.deepEqual(r.view.promptPairs[0], followupPrompt(['number'], CLAIM_ID), `P2-3 ${mode}: only the claim number`);
    r = await run(['पता नहीं'], r.session, { ...opts, lang: 'hi' });
    assert.equal(r.session.phase, 'readback', `P2-3 ${mode}`);
    out = acceptDraft(r.session).view.output;
    contains(out.en, ['for Rs 50000', 'My UAN is 100987654321.', NOT_DECIDED_EN], `P2-3 ${mode}`);
    assert.ok(!out.en.includes('EPFO office'), `P2-3 ${mode}: no office part in English`);
    assert.ok(hasQuestions(out.en, D1_EN));
    contains(out.hi, ['₹50000', '(EPFO दफ़्तर: लखनऊ)'], `P2-3 hi ${mode}`);
    assert.ok(!/[\u0900-\u097F]/.test(out.en), `P2-3 ${mode}: no Devanagari in English`);
  }, pfClaude);
});

const pfBase = (over = {}) => ({ ...newSession(), case_id: 'pf', has_number: 'yes', date: { day: null, month: 3, year: 2025 }, number: 'PUPUN1', ...over });

test('AC-150: pf status sentences, R1-R4, D-1 questions', () => {
  const cases = [
    [{ status: 'rejected', rejection_count: 1 }, 'It was rejected once.', 'यह दावा एक बार खारिज किया गया।'],
    [{ status: 'rejected', rejection_count: 2 }, 'It was rejected 2 times.', 'यह दावा 2 बार खारिज किया गया।'],
    [{ status: 'rejected' }, 'It was rejected.', 'यह दावा खारिज किया गया।'],
    [{ status: 'rejected', rejection_count: 2, rejection_date: { day: 5, month: 5, year: 2025 } }, 'It was rejected 2 times, most recently on 5 May 2025.', 'यह दावा 2 बार खारिज किया गया, आख़िरी बार 5 मई 2025 को।'],
  ];
  for (const [over, en, hi] of cases) {
    const d = renderDraft(pfBase(over));
    assert.ok(d.en.includes(` ${en} Please provide the following information:`), en);
    assert.ok(d.hi.includes(` ${hi} कृपया निम्नलिखित सूचना प्रदान करें:`), hi);
    assert.ok(!d.en.includes(NOT_DECIDED_EN) && !d.hi.includes(NOT_DECIDED_HI));
    assert.ok(hasQuestions(d.en, R_EN) && hasQuestions(d.hi, R_HI));
  }
  let d = renderDraft(pfBase({ status: 'pending' }));
  assert.ok(d.en.includes(NOT_DECIDED_EN) && d.hi.includes(NOT_DECIDED_HI));
  assert.ok(hasQuestions(d.en, D1_EN) && hasQuestions(d.hi, D1_HI));
  d = renderDraft(pfBase());
  assert.ok(!d.en.includes(NOT_DECIDED_EN) && !d.en.includes('rejected') && !d.hi.includes(NOT_DECIDED_HI));
  assert.ok(hasQuestions(d.en, D1_EN) && hasQuestions(d.hi, D1_HI));
  // the full sentence, every part
  d = renderDraft(pfBase({ form: 'Form 19', amount: '120000', office: 'Noida', uan: '101234567890', status: 'pending', date: { day: 10, month: 6, year: 2025 } }));
  assert.ok(d.en.includes('I applied for a PF claim (Form 19) on 10 June 2025 (application/claim number: PUPUN1) for Rs 120000 (EPFO office: Noida). My UAN is 101234567890. It has not been decided yet. Please provide the following information:'));
  assert.ok(d.hi.includes('मैंने 10 जून 2025 को पीएफ दावे (Form 19) के लिए आवेदन किया था (आवेदन/दावा संख्या: PUPUN1), राशि ₹120000 (EPFO दफ़्तर: Noida)। मेरा UAN 101234567890 है। इस पर अब तक निर्णय नहीं हुआ है। कृपया निम्नलिखित सूचना प्रदान करें:'));
});

test('AC-150: "do baar office gaya" sets no rejection; a UAN or amount is never the claim number; sawal do hatao on R1-R4', async () => {
  let r = await run(['Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi'], start({ has: 'yes' }));
  assert.notEqual(r.session.status, 'rejected');
  assert.equal(r.session.rejection_count, null);
  r = await run(['My PF claim for 48000 rupees, claim filed in March 2025, my UAN is 100234567890'], start({ has: 'yes' }));
  assert.equal(r.session.uan, '100234567890');
  assert.equal(r.session.amount, '48000');
  assert.equal(r.session.number, null);
  r = await run(['sawal do hatao'], { ...pfBase({ status: 'rejected' }), phase: 'readback' });
  const d = renderDraft(r.session);
  assert.ok(hasQuestions(d.en, [R_EN[0], R_EN[2], R_EN[3]]) && !d.en.includes('4. '));
});

test('AC-151: PF follow-ups ask the status with three buttons, in both modes', async () => {
  await bothModes(async (mode, opts) => {
    let r = await run(['Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi'], start({ has: 'yes' }), opts);
    assert.deepEqual(r.view.promptPairs[0], followupPrompt(['number', 'date'], CLAIM_ID), `${mode}: AC-12 story`);
    assert.deepEqual(dialogue.statusButtons(r.session), [], `${mode}: no status buttons`);
    r = await run(['I applied for my PF claim in March 2025, claim number 12345'], start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(r.session.phase, 'followup', mode);
    assert.deepEqual(r.view.promptPairs[0], S.statusLine, `${mode}: the status line is the prompt`);
    assert.deepEqual(dialogue.statusButtons(r.session).map((b) => b.pair), [S.statusRejected, S.statusPending, S.statusDontKnow]);
    const rej = dialogue.pickStatus(r.session, 'rejected', { lang: 'en' });
    assert.equal(rej.session.phase, 'readback');
    let d = renderDraft(rej.session);
    assert.ok(d.en.includes(' It was rejected. ') && hasQuestions(d.en, R_EN), mode);
    const dk = dialogue.pickStatus(r.session, 'dont_know', { lang: 'en' });
    d = renderDraft(dk.session);
    assert.ok(!d.en.includes('rejected') && !d.en.includes(NOT_DECIDED_EN), mode);
  }, (task, t) => (task === 'extract' && /PF/.test(t) ? { ...EXTRACT_NONE, case_ids: ['pf'], number: t.includes('12345') ? '12345' : null, date: t.includes('2025') ? { day: null, month: 3, year: 2025 } : null } : null));
});

test('Ruling R-1: "from" after a date is a D-32 marker unless followed by the, a, my or our', async () => {
  const { extractDate } = await import('../public/engine/extract.js');
  assert.deepEqual(extractDate('I applied in March 2025 from the Pune office', false), { day: null, month: 3, year: 2025 });
  assert.deepEqual(extractDate('I applied in March 2025 from my home', false), { day: null, month: 3, year: 2025 });
  assert.equal(extractDate('I applied in March 2025 from April it is stuck', false), null);
  assert.equal(extractDate('I applied in March 2025 from', false), null);
  assert.equal(extractDate('March se atka hai, aavedan kiya tha', false), null);
});

test('AC-167 (AC-18): the pf read-back shows and speaks the office, amount, UAN and status sentences', () => {
  const s = pfBase({ office: 'Pune', amount: '48000', uan: '100234567890', status: 'rejected', rejection_count: 2, phase: 'readback' });
  const r = readbackScript(s, 'en');
  const pairs = r.pairs.slice(3, 7);
  assert.deepEqual(pairs, [
    { hi: 'EPFO दफ़्तर: Pune', en: 'EPFO office: Pune' },
    { hi: 'राशि: ₹48000', en: 'Amount: Rs 48000' },
    { hi: 'मेरा UAN 100234567890 है।', en: 'My UAN is 100234567890.' },
    { en: 'It was rejected 2 times.', hi: 'यह दावा 2 बार खारिज किया गया।' },
  ]);
  for (const p of pairs) assert.ok(r.spoken.includes(p.en));
  assert.ok(r.spoken.includes(`Question 1: ${R_EN[0]}`));
});

// ---- Problem 3: corrections (AC-152, AC-153) ----

const S1_STORY = 'I applied in March 2025, my PF claim is stuck, my claim number is 100234567890, Pune office, amount 48000 rupees.';
const s1Claude = (task, t) => {
  if (task === 'extract' && t === S1_STORY) return { ...EXTRACT_NONE, case_ids: ['pf'], number: '100234567890', date: { day: null, month: 3, year: 2025 } };
  return pfClaude(task, t);
};

async function s1(opts) {
  const r = await run([S1_STORY], start({ has: 'yes' }), { ...opts, lang: 'en' });
  assert.equal(r.session.phase, 'readback', 'S1: no follow-up');
  const s = r.session;
  assert.equal(s.number, '100234567890');
  assert.equal(s.uan, null);
  assert.equal(s.status, 'pending');
  assert.equal(s.office, 'Pune');
  assert.equal(s.amount, '48000');
  assert.deepEqual(s.date, { day: null, month: 3, year: 2025 });
  return s;
}

const C_ROWS = {
  C1: ['That number is my UAN, not the claim number.', 'woh number mera UAN hai, claim number nahi', 'वो नंबर मेरा यूएएन है, क्लेम नंबर नहीं', 'वह संख्या मेरा यूएएन है, दावा संख्या नहीं'],
  C2: ['Remove the claim number.', 'claim number hata do', 'क्लेम नंबर हटा दो', 'दावा संख्या हटाइए'],
  C3: ['It was rejected, not pending.', 'claim reject ho gaya tha, pending nahi hai', 'क्लेम रिजेक्ट हो गया था, पेंडिंग नहीं है', 'दावा खारिज हो गया था, लंबित नहीं है'],
  C4: ['Change the office to Nashik.', 'office Pune nahi, Nashik hai', 'ऑफिस पुणे नहीं, नासिक है', 'दफ़्तर बदलिए, नासिक है'],
  C5: ['Change the amount to 52,000.', 'amount 52 hazaar hai', 'अमाउंट बावन हज़ार है', 'राशि बावन हज़ार रुपये है'],
  C6: ['Change the date to 15 April 2025.', 'date 15 April 2025 kar do', 'डेट पंद्रह अप्रैल दो हज़ार पच्चीस है', 'तारीख़ पंद्रह अप्रैल दो हज़ार पच्चीस कर दीजिए'],
  C7: ['My UAN is 1002 3456 7891.', 'UAN badlo, 100234567891', 'यूएएन बदलो, एक शून्य शून्य दो तीन चार पाँच छह सात आठ नौ एक', 'मेरी यूएएन संख्या 100 234 567 891 है'],
};
const FORMS = ['EN', 'HL', 'HD', 'HI'];

function checkC(row, form, out, label) {
  const en = out.en;
  if (row === 'C1') { assert.ok(en.includes('My UAN is 100234567890.') && !en.includes('application/claim number'), label); }
  if (row === 'C2') {
    assert.ok(!en.includes('application/claim number'), label);
    assert.ok(out.notGiven && out.notGiven.en.includes('claim ID'), label);
  }
  if (row === 'C3') assert.ok(en.includes(' It was rejected. ') && !en.includes(NOT_DECIDED_EN) && hasQuestions(en, R_EN), label);
  if (row === 'C4') {
    if (form === 'EN' || form === 'HL') assert.ok(en.includes('(EPFO office: Nashik)'), label);
    else {
      assert.ok(out.hi.includes('(EPFO दफ़्तर: नासिक)'), label);
      assert.ok(!/[ऀ-ॿ]/.test(en), `${label}: AC-156`);
      assert.ok(out.leftOut.some((m) => m.en.startsWith('Your EPFO office has characters')), `${label}: left-out label`);
      assert.ok(!out.failedChecks.some((c) => c.en.startsWith('RTI Online characters')), `${label}: check 6`);
    }
  }
  if (row === 'C5') assert.ok(en.includes('for Rs 52000'), label);
  if (row === 'C6') assert.ok(en.includes('15 April 2025'), label);
  if (row === 'C7') assert.ok(en.includes('My UAN is 100234567891.'), label);
}

test('AC-152: every C1-C7 row in all four forms gives its expected result from S1, in both modes', async () => {
  await bothModes(async (mode, opts) => {
    const base = await s1(opts);
    for (const [row, forms] of Object.entries(C_ROWS)) {
      for (let i = 0; i < 4; i += 1) {
        const label = `${row} ${FORMS[i]} ${mode}`;
        const r = await run([forms[i]], base, { ...opts, lang: i ? 'hi' : 'en' });
        assert.notDeepEqual(r.view.promptPairs[0], S.notUnderstood, `${label}: D-7h shown`);
        assert.equal(r.session.phase, 'readback', label);
        assert.ok(r.view.draftEn, `${label}: the draft is read back`);
        checkC(row, FORMS[i], acceptDraft(r.session).view.output, label);
      }
    }
  }, s1Claude);
});

test('AC-153: W-A-corr in both modes; a UAN swap with a claim number that is not 12 digits gives D-7h', async () => {
  await bothModes(async (mode, opts) => {
    const base = await s1(opts);
    let r = await run(['That number is my UAN, not the claim number. Also the claim was rejected twice, it is not undecided.'], base, { ...opts, lang: 'en' });
    let en = renderDraft(r.session).en;
    assert.ok(en.includes('My UAN is 100234567890.') && !en.includes('application/claim number') && en.includes('It was rejected 2 times.') && hasQuestions(en, R_EN), `${mode} step 1`);
    r = await run(['remove the claim number'], r.session, { ...opts, lang: 'en' });
    assert.notDeepEqual(r.view.promptPairs[0], S.notUnderstood, `${mode} step 2`);
    assert.equal(renderDraft(r.session).en, en, `${mode} step 2: unchanged`);
    r = await run(['change the number to PUPUN00123450000098765'], r.session, { ...opts, lang: 'en' });
    en = renderDraft(r.session).en;
    assert.ok(en.includes('(application/claim number: PUPUN00123450000098765)'), `${mode} step 3`);
    // AC-153 second part
    const before = renderDraft(r.session).en;
    r = await run(['That number is my UAN, not the claim number'], r.session, { ...opts, lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], S.notUnderstood, `${mode}: D-7h`);
    assert.equal(renderDraft(r.session).en, before, `${mode}: unchanged`);
  }, s1Claude);
});

// ---- Problem 4: identifiers and progress facts (AC-154 to AC-156) ----

const idClaude = (task, t) => {
  if (task !== 'extract') return null;
  if (t === STORY_D) return { ...EXTRACT_NONE, case_ids: ['passport'], date: { day: null, month: 1, year: null }, still_missing: [] };
  if (t.includes('जनवरी 2026')) return { ...EXTRACT_NONE, date: { day: null, month: 1, year: 2026 } };
  if (/passport renewal/.test(t)) return { ...EXTRACT_NONE, case_ids: ['passport'], date: { day: null, month: 2, year: 2026 } };
  if (/^Passport ke liye/.test(t)) return { ...EXTRACT_NONE, case_ids: ['passport'], date: { day: 5, month: 3, year: 2026 } };
  if (/इनकम टैक्स/.test(t)) return { ...EXTRACT_NONE, case_ids: ['itr'], date: { day: null, month: 7, year: 2025 } };
  if (/pata nahi/.test(t)) return { ...EXTRACT_NONE, dont_know: ['number'] };
  if (/passport/i.test(t)) return { ...EXTRACT_NONE, case_ids: ['passport'] };
  return null;
};
const ID = (key) => S.identifierPrompts[key];

test('AC-154: rows W-D, P4-1, P4-2 and P4-3 give their expected results in both modes', async () => {
  await bothModes(async (mode, opts) => {
    // W-D
    let r = await run([STORY_D, 'जनवरी 2026'], start({ has: 'no' }), { ...opts, lang: 'hi' });
    assert.deepEqual(r.view.promptPairs[0], ID('passport_file'), `W-D ${mode}: file number prompt`);
    assert.deepEqual(dialogue.dontHaveButtons(r.session).map((b) => b.pair), [S.dontHaveThis], `W-D ${mode}`);
    r = dontHave(r.session, 'identifier', { lang: 'hi' });
    assert.deepEqual(r.view.promptPairs[0], ID('passport_psk'), `W-D ${mode}: PSK prompt`);
    r = await run(['Lucknow', 'ठीक है'], r.session, { ...opts, lang: 'hi' });
    assert.equal(r.view.screen, 'output', `W-D ${mode}`);
    let out = r.view.output;
    const iDate = out.en.indexOf('January 2026');
    const iId = out.en.indexOf('Details to identify my application: Passport Seva Kendra: Lucknow.');
    const iFact = out.en.indexOf('Police verification has been completed.');
    const iNd = out.en.indexOf(NOT_DECIDED_EN);
    assert.ok(iDate > 0 && iId > iDate && iFact > iId && iNd > iFact, `W-D ${mode}: order\n${out.en}`);
    assert.ok(out.hi.includes('पुलिस वेरिफिकेशन पूरा हो चुका है।'), `W-D ${mode}`);
    assert.deepEqual(out.summary[2].lines, ['नहीं है', "Don't have one"]);
    // P4-1
    r = await run(['I applied for my passport renewal in February 2026 at the Lucknow Passport Seva Kendra. Police verification is done but I have not received the passport.'], start({ has: 'no' }), { ...opts, lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], ID('passport_file'), `P4-1 ${mode}`);
    r = dontHave(r.session, 'identifier', { lang: 'en' });
    assert.equal(r.session.phase, 'readback', `P4-1 ${mode}: the only identifier prompt is the file number`);
    out = acceptDraft(r.session).view.output;
    contains(out.en, ['Details to identify my application: Passport Seva Kendra: Lucknow.', 'Police verification has been completed.'], `P4-1 ${mode}`);
    // P4-2
    r = await run(['Passport ke liye 5 March 2026 ko apply kiya tha, police verification abhi tak nahi hua, teen mahine ho gaye.'], start({ has: 'no' }), { ...opts, lang: 'en' });
    r = dontHave(r.session, 'identifier', { lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], ID('passport_psk'), `P4-2 ${mode}`);
    r = await run(['Ghaziabad'], r.session, { ...opts, lang: 'en' });
    out = acceptDraft(r.session).view.output;
    contains(out.en, ['Passport Seva Kendra: Ghaziabad', 'Police verification has not been done yet.'], `P4-2 ${mode}`);
    assert.ok(!out.en.includes('has been completed'));
    // P4-3
    r = await run(['मेरा इनकम टैक्स रिफंड नहीं आया। जुलाई 2025 में रिटर्न भरा था और ई-वेरिफाई भी कर दिया था।'], start({ has: 'no' }), { ...opts, lang: 'hi' });
    assert.deepEqual(r.view.promptPairs[0], ID('itr_ay'), `P4-3 ${mode}`);
    r = await run(['2025-26'], r.session, { ...opts, lang: 'hi' });
    out = acceptDraft(r.session).view.output;
    contains(out.en, ['Details to identify my application: Assessment year: 2025-26.', 'I have e-verified the return.'], `P4-3 ${mode}`);
    assert.ok(out.hi.includes('मैंने रिटर्न ई-वेरिफाई कर दिया है।'));
  }, idClaude);
});

test('AC-154: identifier prompt rules', async () => {
  // "Yes" and a number given: no identifier prompt
  let r = await run(['My passport application is stuck, file number BP1234567 applied on 3 March 2026'], start({ has: 'yes' }), { lang: 'en' });
  assert.equal(r.session.phase, 'readback');
  // passport, "Yes", "pata nahi" for the number: the PSK prompt, not the file-number prompt
  r = await run(['My passport application is stuck, applied on 3 March 2026', 'pata nahi'], start({ has: 'yes' }), { lang: 'en' });
  assert.deepEqual(r.view.promptPairs[0], ID('passport_psk'));
  r = dontHave(r.session, 'identifier', { lang: 'en' });
  assert.equal(r.session.phase, 'readback', 'a tapped identifier is not asked again');
  // after three rounds, the identifier prompts are still shown
  r = await run(['mera ESI ka paisa atka hai', 'kuch nahi', 'kuch nahi', 'kuch nahi'], start({ has: 'no' }), { lang: 'en' });
  assert.equal(r.session.rounds_used, 3);
  assert.deepEqual(r.view.promptPairs[0], ID('esi_employer'));
  // pf: UAN then office; a UAN that is not 12 digits is asked once more with the 12.13 message, then left
  r = await run(['Mera PF ka paisa atka hai, 12 March 2026 ko aavedan kiya tha'], start({ has: 'no' }), { lang: 'en' });
  assert.deepEqual(r.view.promptPairs[0], ID('pf_uan'));
  r = await run(['1234'], r.session, { lang: 'en' });
  assert.deepEqual(r.view.promptPairs.slice(0, 2), [S.uanTwelve, ID('pf_uan')]);
  assert.deepEqual(r.view.speak.slice(0, 2), [S.uanTwelve.en, ID('pf_uan').en]);
  r = await run(['5678'], r.session, { lang: 'en' });
  assert.deepEqual(r.view.promptPairs[0], ID('pf_office'));
  r = await run(['Nashik'], r.session, { lang: 'en' });
  assert.equal(r.session.phase, 'readback');
  assert.equal(r.session.uan, null);
  assert.equal(r.session.office, 'Nashik');
  // no prompt asks for the Aadhaar number
  for (const key of Object.keys(S.identifierPrompts)) assert.ok(!/aadhaar number|आधार नंबर/i.test(S.identifierPrompts[key].en + S.identifierPrompts[key].hi));
  r = await run(['Mera aadhaar update atka hai, 12 March 2026 ko aavedan kiya tha'], start({ has: 'no' }), { lang: 'en' });
  assert.deepEqual(r.view.promptPairs[0], ID('aadhaar_centre'));
  // over 100 characters: the D-62 too-long prompt, the identifier is still asked
  r = await run(['x '.repeat(60)], r.session, { lang: 'en' });
  assert.equal(r.session.id_asking, 'aadhaar_centre');
});

test('AC-155: progress-fact sentences, negations, and their order', async () => {
  const facts = [
    ['passport', 'police verification ho gaya', 'Police verification has been completed.', 'पुलिस वेरिफिकेशन पूरा हो चुका है।'],
    ['passport', 'पुलिस वेरिफिकेशन हो गया', 'Police verification has been completed.', 'पुलिस वेरिफिकेशन पूरा हो चुका है।'],
    ['passport', 'police verification complete', 'Police verification has been completed.', 'पुलिस वेरिफिकेशन पूरा हो चुका है।'],
    ['passport', 'police verification nahi hua', 'Police verification has not been done yet.', 'पुलिस वेरिफिकेशन अभी तक नहीं हुआ है।'],
    ['passport', 'police verification not done', 'Police verification has not been done yet.', 'पुलिस वेरिफिकेशन अभी तक नहीं हुआ है।'],
    ['passport', 'police verification pending', 'Police verification has not been done yet.', 'पुलिस वेरिफिकेशन अभी तक नहीं हुआ है।'],
    ['passport', 'पुलिस वेरिफिकेशन नहीं हुआ', 'Police verification has not been done yet.', 'पुलिस वेरिफिकेशन अभी तक नहीं हुआ है।'],
    ['itr', 'maine e-verify kar diya', 'I have e-verified the return.', 'मैंने रिटर्न ई-वेरिफाई कर दिया है।'],
    ['itr', 'return e-verified', 'I have e-verified the return.', 'मैंने रिटर्न ई-वेरिफाई कर दिया है।'],
    ['itr', 'ई-वेरिफाई कर दिया', 'I have e-verified the return.', 'मैंने रिटर्न ई-वेरिफाई कर दिया है।'],
    ['aadhaar', 'biometric ho gaya', 'My biometrics have been taken.', 'मेरा बायोमेट्रिक लिया जा चुका है।'],
    ['aadhaar', 'बायोमेट्रिक हो गया', 'My biometrics have been taken.', 'मेरा बायोमेट्रिक लिया जा चुका है।'],
    ['esi', 'documents submitted', 'I have submitted the documents.', 'मैंने दस्तावेज़ जमा कर दिए हैं।'],
    ['nps', 'maine jama kar diye', 'I have submitted the documents.', 'मैंने दस्तावेज़ जमा कर दिए हैं।'],
    ['post', 'दस्तावेज़ जमा कर दिए', 'I have submitted the documents.', 'मैंने दस्तावेज़ जमा कर दिए हैं।'],
    ['civil_pension', 'कागज़ जमा कर दिए', 'I have submitted the documents.', 'मैंने दस्तावेज़ जमा कर दिए हैं।'],
  ];
  const { progressFacts } = await import('../public/engine/extract.js');
  for (const [caseId, said, en, hi] of facts) {
    const s = { ...newSession(), case_id: caseId, has_number: 'yes', number: 'X12345', progress: progressFacts(said) };
    const d = renderDraft(s);
    assert.ok(d.en.includes(` ${en} It has not been decided yet.`), `${said}\n${d.en}`);
    assert.ok(d.hi.includes(` ${hi} इस पर अब तक निर्णय नहीं हुआ है।`), said);
  }
  for (const said of ['e-verify nahi kiya', 'not e-verified', 'biometric nahi hua', 'documents not submitted', 'दस्तावेज़ जमा नहीं किए']) {
    assert.deepEqual(progressFacts(said), [], said);
  }
  const s = { ...newSession(), case_id: 'passport', has_number: 'no', identifiers: { passport_psk: 'Lucknow' }, progress: progressFacts('police verification ho gaya, documents submitted') };
  const d = renderDraft(s);
  assert.ok(d.en.includes('I applied for a passport. Details to identify my application: Passport Seva Kendra: Lucknow. Police verification has been completed. I have submitted the documents. It has not been decided yet.'), d.en);
  assert.ok(d.hi.includes('मेरे आवेदन की पहचान के लिए विवरण: पासपोर्ट सेवा केंद्र: Lucknow। पुलिस वेरिफिकेशन पूरा हो चुका है। मैंने दस्तावेज़ जमा कर दिए हैं। इस पर'), d.hi);
  // a Devanagari identifier is kept in Hindi, left out of English, with its label in the D-48 message
  const dev = { ...s, identifiers: { passport_psk: 'लखनऊ', passport_file: 'LKO123' }, accepted: true };
  const out = buildOutput(dev);
  assert.ok(out.en.includes('Details to identify my application: Passport file number: LKO123.') && !/[ऀ-ॿ]/.test(out.en));
  assert.ok(out.hi.includes('पासपोर्ट फ़ाइल नंबर: LKO123, पासपोर्ट सेवा केंद्र: लखनऊ'));
  assert.ok(out.leftOut.some((m) => m.en.startsWith('Your Passport Seva Kendra has characters')));
  assert.equal(out.ready, true);
});

// ---- Claude mode (AC-157) ----

test('AC-157: a bad LLM value gives the no-key result for that field; a good one fills a field the rules left empty', async () => {
  const STORY = 'Mera PF claim number 55555 hai, 12 March 2026 ko aavedan kiya tha';
  const bad = { ...EXTRACT_NONE, case_ids: ['pf'], number: '77777', date: { day: 12, month: 3, year: 2026 }, uan: '999988887777', amount: '70000', office: 'Mumbai', status: 'closed', form: 'Form 99', rejection_count: 4, progress_fact_ids: ['magic'], identifiers: { passport_psk: 'Delhi' } };
  const noKey = (await run([STORY], start({ has: 'yes' }))).session;
  const c = await claudeMode((task, t) => (task === 'extract' && t === STORY ? bad : null));
  try {
    const s = (await run([STORY], start({ has: 'yes' }), { llm: c.llm })).session;
    for (const f of ['number', 'uan', 'amount', 'office', 'status', 'form', 'rejection_count', 'progress', 'identifiers']) {
      assert.deepEqual(s[f], noKey[f], f);
    }
  } finally {
    await c.close();
  }
  // a count not said, with a listed status: the status is used, the count is dropped
  const c2 = await claudeMode((task, t) => (task === 'extract' && t === STORY ? { ...bad, status: 'rejected' } : null));
  try {
    const s = (await run([STORY], start({ has: 'yes' }), { llm: c2.llm })).session;
    assert.equal(s.status, 'rejected');
    assert.equal(s.rejection_count, null);
  } finally {
    await c2.close();
  }
  // good values (said, but not found by the rules) fill the empty fields
  const P = 'Passport atka hai, Lucknow wale kendra mein diya tha, police verification complete, number nahi hai';
  const c3 = await claudeMode((task, t) => (task === 'extract' && t === P ? { ...EXTRACT_NONE, case_ids: ['passport'], identifiers: { passport_psk: 'Lucknow' }, progress_fact_ids: ['passport_done'] } : null));
  try {
    const s = (await run([P], start({ has: 'no' }), { llm: c3.llm })).session;
    assert.deepEqual(s.identifiers, { passport_psk: 'Lucknow' });
    assert.deepEqual(s.progress, ['passport_done']);
  } finally {
    await c3.close();
  }
});

test('AC-157: LLM correction ops are checked; a stub error or no answer in time gives the no-key result and the flow completes', async () => {
  const base = await s1({ llm: null });
  const c = await claudeMode((task, t) => {
    if (task !== 'correct') return null;
    if (t === 'make it the Mumbai one') return { ...CORRECT_NONE, ops: [{ op: 'set_office', office: 'Mumbai' }] };
    if (t === 'make it the other one') return { ...CORRECT_NONE, ops: [{ op: 'set_office', office: 'Chennai' }, { op: 'set_uan', uan: '111122223333' }] };
    return null;
  });
  try {
    let r = await run(['make it the Mumbai one'], base, { llm: c.llm, lang: 'en' });
    assert.equal(r.session.office, 'Mumbai');
    r = await run(['make it the other one'], base, { llm: c.llm, lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], S.notUnderstood);
    assert.equal(r.session.office, 'Pune');
    assert.equal(r.session.uan, null);
  } finally {
    await c.close();
  }
  // stub error: every step gets the rule result; W-A completes
  const stub = await startStub(() => ({ status: 500, body: {} }));
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  const noKey = await run([STORY_A, 'PUPUN00123450000098765', 'theek hai'], start({ has: 'yes' }), { lang: 'en' });
  try {
    const r = await run([STORY_A, 'PUPUN00123450000098765', 'theek hai'], start({ has: 'yes' }), { llm: llmAdapter(app.base), lang: 'en' });
    assert.equal(r.view.screen, 'output');
    assert.equal(r.view.output.en, noKey.view.output.en);
  } finally {
    await app.close();
    await stub.close();
  }
  // no answer within the limit
  const never = () => new Promise(() => {});
  const r = await run([STORY_A, 'PUPUN00123450000098765', 'theek hai'], start({ has: 'yes' }), { llm: never, llmTimeoutMs: 50, lang: 'en' });
  assert.equal(r.view.output.en, noKey.view.output.en);
});

test('§3.11.8: the server keeps the optional fields, makes a bad one null, and drops a bad op', async () => {
  const c = await claudeMode((task) => (task === 'extract'
    ? { ...EXTRACT_NONE, uan: '100234567890', status: 'closed', form: 'Form 19', identifiers: { passport_psk: 'X', bogus: 'Y' }, progress_fact_ids: ['documents', 'magic'] }
    : { ...CORRECT_NONE, ops: [{ op: 'set_uan', uan: '100234567890' }, { op: 'fly' }] }));
  try {
    const x = await c.llm('extract', 'test text', { case_id: null, candidate_case_ids: [], missing: ['case'] });
    assert.equal(x.uan, '100234567890');
    assert.equal(x.status, null);
    assert.equal(x.form, 'Form 19');
    assert.deepEqual(x.identifiers, { passport_psk: 'X' });
    assert.deepEqual(x.progress_fact_ids, ['documents']);
    const y = await c.llm('correct', 'test text', { case_id: 'pf', question_count: 4 });
    assert.deepEqual(y.ops, [{ op: 'set_uan', uan: '100234567890' }]);
  } finally {
    await c.close();
  }
});

// ---- PF order block (AC-163, AC-166) ----

const ORDER_TITLE = { hi: 'आपका PF कैसे निकलवाएँ, क्रम से', en: 'Getting your PF released, in order' };
const ORDER_LINE1 = { hi: '1. आज: नीचे दी गई शिकायत EPFO के शिकायत पोर्टल पर दर्ज करें।', en: '1. Today: file the complaint below on the EPFO grievance portal.' };
const ORDER_LINE2_NO_N = { hi: '2. अगर हल न हो, तो नीचे दिया RTI, RTI Online पर फ़ाइल करें।', en: '2. If it is not resolved, file the RTI below on RTI Online.' };

test('AC-163: the W-A output has the order block, word for word, with no N in line 2, in both modes', async () => {
  await bothModes(async (mode, opts) => {
    const r = await run([STORY_A, 'PUPUN00123450000098765', 'theek hai'], start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(r.view.screen, 'output', mode);
    const o = r.view.output;
    assert.deepEqual(o.order, { title: ORDER_TITLE, lines: [ORDER_LINE1, ORDER_LINE2_NO_N] }, mode);
    for (const l of o.order.lines) assert.doesNotMatch(`${l.hi} ${l.en}`, /दिन में|in \d+ days|\{N\}/, mode);
  }, pfClaude);
});

test('AC-166: the N-1 output and the information-path output have no order block', async () => {
  await bothModes(async (mode, opts) => {
    const n1 = await run(['I booked a speed post on 3 November 2026 and it never reached. Receipt number EE123456789IN.', '3 November 2026', 'theek hai'],
      start({ has: 'yes' }), { ...opts, lang: 'en' });
    assert.equal(n1.view.screen, 'output', mode);
    assert.equal(n1.view.output.caseId, 'post', mode);
    assert.equal(n1.view.output.order ?? null, null, mode);
    assert.equal(n1.view.output.grievance ?? null, null, mode);
  }, (task, t) => (task === 'extract' && t.startsWith('I booked')
    ? { ...EXTRACT_NONE, case_ids: ['post'], number: 'EE123456789IN', date: { day: 3, month: 11, year: 2026 } }
    : task === 'extract' && t === '3 November 2026' ? { ...EXTRACT_NONE, date: { day: 3, month: 11, year: 2026 } } : null));
  const info = await run(['How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024', 'Ministry of Jal Shakti', 'yes'],
    start({ path: 'info' }), { lang: 'en' });
  assert.equal(info.view.screen, 'output');
  assert.equal(info.view.output.order ?? null, null);
  assert.equal(info.view.output.grievance ?? null, null);
});

// ---- PF grievance block, [cut 5] (AC-164) ----

const GRIEVANCE_TAIL = ' Please settle my claim. If it cannot be settled, please tell me in writing the exact reason and what I need to do to correct it.';

test('AC-164: the W-A grievance text is the §3.11.7 template with the RTI facts, in the D-48 set, and the portal is as recorded', async () => {
  const research = await readFile(new URL('../docs/research.md', import.meta.url), 'utf8');
  await bothModes(async (mode, opts) => {
    const r = await run([STORY_A, 'PUPUN00123450000098765', 'theek hai'], start({ has: 'yes' }), { ...opts, lang: 'en' });
    const g = r.view.output.grievance;
    assert.equal(g.text, 'I applied for a PF claim in March 2025 (claim ID: PUPUN00123450000098765) for Rs 48000 (EPFO office: Pune).'
      + ' My UAN is 100234567890. It was rejected 2 times.' + GRIEVANCE_TAIL, mode);
    assert.deepEqual(rtiOnlineBadChars(g.text), [], mode);
    assert.equal(g.portal, GRIEVANCE_PORTAL);
  }, pfClaude);
  assert.ok(research.includes(`Name: **${GRIEVANCE_PORTAL.name}**. URL: **${GRIEVANCE_PORTAL.url}**`), 'portal name and URL as in research.md');
  assert.ok(/\*\*Grievance portal \(status: unverified\)\.\*\*/.test(research) && GRIEVANCE_PORTAL.verified === false);
  assert.ok(research.includes(`Limit recorded: ${GRIEVANCE_PORTAL.limit} characters.`));
});

test('AC-164: at the maximum lengths the grievance text is within the recorded limit', () => {
  const session = {
    ...newSession(), case_id: 'pf', has_number: 'yes', form: 'Form 10C', date: { day: 28, month: 9, year: 2025 },
    number: 'A'.repeat(30), amount: '123456789', office: 'O'.repeat(100), uan: '100234567890',
    status: 'rejected', rejection_count: 9, rejection_date: { day: 30, month: 11, year: 2026 },
  };
  const t = grievanceText(session);
  assert.ok(t.includes('(Form 10C) on 28 September 2025 (claim ID: ' + 'A'.repeat(30) + ') for Rs 123456789 (EPFO office: ' + 'O'.repeat(100) + ').'));
  assert.ok(t.includes('It was rejected 9 times, most recently on 30 November 2026.'));
  assert.ok(t.length <= GRIEVANCE_PORTAL.limit, `${t.length} characters`);
  assert.deepEqual(rtiOnlineBadChars(t), []);
});

test('AC-164: a Devanagari office is left out of the grievance text, as in the RTI text', () => {
  const session = { ...newSession(), case_id: 'pf', office: 'लखनऊ', uan: '100987654321', status: 'pending' };
  assert.equal(grievanceText(session), 'I applied for a PF claim. My UAN is 100987654321. It has not been decided yet.' + GRIEVANCE_TAIL);
});

// ---- Railway options, [cut 3] (AC-161) ----

const C_QUESTIONS = { questions_en: ['How many trains on the Delhi to Patna route ran late in 2024'], questions_hi: ['2024 में दिल्ली से पटना रूट पर कितनी ट्रेनें देर से चलीं'] };
const COMBINED = 'Ministry of Railways, Indian Railways (Northern Railway / East Central Railway)';

async function withQuestions(reply, fn) {
  const c = await claudeMode((task) => (task === 'questions' ? { ...C_QUESTIONS, ...reply } : null));
  try { await fn(c.llm); } finally { await c.close(); }
}

test('AC-161: two valid options give "Which office is right?" with one button each; a tap or an ordinal or name chooses one', async () => {
  await withQuestions({ department_suggestion: COMBINED, department_options: ['Northern Railway', 'East Central Railway'] }, async (llm) => {
    for (const lang of ['hi', 'en']) {
      const r = await run([STORY_C], start({ path: 'info' }), { llm, lang });
      assert.deepEqual(r.view.promptPairs, [INFO.whichOffice], lang);
      assert.deepEqual(r.view.speak, [INFO.whichOffice[lang]], `${lang}: only the question is spoken`);
      const buttons = dialogue.suggestionButtons(r.session);
      assert.deepEqual(buttons.map((b) => b.id), ['option1', 'option2', 'no']);
      assert.deepEqual(buttons.map((b) => b.pair.en), ['Northern Railway', 'East Central Railway', INFO.suggestNo.en]);
      assert.ok(buttons.every((b) => !b.pair.en.includes('/') && !b.pair.hi.includes('/')));
      const tapped = await dialogue.pickSuggestion(r.session, 'option2', { lang });
      assert.equal(tapped.session.phase, 'readback');
      assert.deepEqual(tapped.session.department, { first: 'East Central Railway', en: 'East Central Railway' });
      const out = acceptDraft(tapped.session).view.output;
      assert.ok(out.en.includes('East Central Railway') && out.hi.includes('East Central Railway'));
      assert.ok(!out.en.includes('/ East') && !out.en.includes('Northern'));
      for (const typed of ['east central', 'second', 'doosra', 'दूसरा']) {
        const t = await run([typed], r.session, { llm, lang });
        assert.deepEqual(t.session.department, { first: 'East Central Railway', en: 'East Central Railway' }, typed);
        assert.equal(t.session.phase, 'readback', typed);
      }
      const no = await dialogue.pickSuggestion(r.session, 'no', { lang });
      assert.deepEqual(no.view.promptPairs[0], INFO.department, 'No, I\'ll name it gives the D-60 prompt');
    }
  });
});

test('AC-161: a suggestion with "/" and no options gives the D-60 prompt; fewer than two valid options gives D-71', async () => {
  await withQuestions({ department_suggestion: COMBINED }, async (llm) => {
    const r = await run([STORY_C], start({ path: 'info' }), { llm, lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], INFO.department);
  });
  await withQuestions({ department_suggestion: 'Ministry of Railways', department_options: ['Northern Railway', 'Northern Railway / East Central Railway'] }, async (llm) => {
    const r = await run([STORY_C], start({ path: 'info' }), { llm, lang: 'en' });
    assert.deepEqual(r.view.promptPairs, [INFO.suggest('Ministry of Railways')]);
  });
  await withQuestions({ department_suggestion: 'Northern Railway or East Central Railway', department_options: 'Northern Railway' }, async (llm) => {
    const r = await run([STORY_C], start({ path: 'info' }), { llm, lang: 'en' });
    assert.deepEqual(r.view.promptPairs[0], INFO.department, '" or " is not a suggestion; a non-list is dropped by the server');
  });
});

// ---- Change the office, [cut 2] (AC-162, C8) ----

const NUDGE_PAIRS = [INFO.startAgain, S.refuseLastQuestion];

test('AC-162: "Change the office" on the information-path read-back, the C8 rows, and the edge answers, in both modes', async () => {
  await bothModes(async (mode, opts) => {
    for (const lang of ['hi', 'en']) {
      const base = await run([STORY_C, 'Ministry of Railways'], start({ path: 'info' }), { ...opts, lang });
      assert.equal(base.session.phase, 'readback', `${mode} ${lang}`);
      const qs = infoQuestions(base.session);
      const changed = (r, label) => {
        assert.equal(r.session.phase, 'readback', label);
        assert.deepEqual(r.session.department, { first: 'East Central Railway', en: 'East Central Railway' }, label);
        assert.deepEqual(infoQuestions(r.session), qs, `${label}: same questions`);
        const out = acceptDraft(r.session).view.output;
        assert.ok(out.en.includes('East Central Railway') && out.hi.includes('East Central Railway') && out.public_authority === 'East Central Railway', label);
      };
      // the button: the D-60 department prompt, spoken; then the new office
      const tap = dialogue.changeOffice(base.session, { lang });
      assert.deepEqual(tap.view.promptPairs, [INFO.department]);
      assert.deepEqual(tap.view.speak, [INFO.department[lang]]);
      assert.equal(tap.session.phase, 'followup');
      changed(await run(['East Central Railway'], tap.session, { ...opts, lang }), `${mode} ${lang} tap`);
      // C8 in four forms
      changed(await run(['Change the office to East Central Railway.'], base.session, { ...opts, lang }), `${mode} ${lang} C8 EN`);
      changed(await run(['office badlo, East Central Railway'], base.session, { ...opts, lang }), `${mode} ${lang} C8 HL`);
      for (const t of ['ऑफिस बदलना है', 'विभाग बदलिए']) {
        const p = await run([t], base.session, { ...opts, lang });
        assert.deepEqual(p.view.promptPairs, [INFO.department], `${mode} ${lang} ${t}`);
        changed(await run(['East Central Railway'], p.session, { ...opts, lang }), `${mode} ${lang} ${t}`);
      }
      // a state body gives D-7e; "pata nahi" returns to the read-back unchanged
      const state = await run(['nagar nigam Lucknow'], tap.session, { ...opts, lang });
      assert.equal(state.view.screen, 'no_draft');
      assert.equal(state.view.reason, 'state');
      const back = await run(['pata nahi'], tap.session, { ...opts, lang });
      assert.equal(back.session.phase, 'readback');
      assert.deepEqual(back.session.department, base.session.department);
      assert.equal(back.view.promptPairs.some((p) => NUDGE_PAIRS.includes(p)), false, 'no message');
      // "number badlo": the §3.11.6 Start-again message, draft unchanged
      const nb = await run(['number badlo'], base.session, { ...opts, lang });
      assert.deepEqual(nb.view.promptPairs, [{ hi: "आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए।", en: "To change the information you asked for, press 'Start again'." }]);
      assert.equal(renderDraft(nb.session).en, renderDraft(base.session).en);
    }
  });
  // never on the stuck path
  const stuck = await run([STORY_A, 'PUPUN00123450000098765'], start({ has: 'yes' }), { lang: 'en' });
  assert.equal(stuck.session.phase, 'readback');
  assert.equal(dialogue.changeOffice(stuck.session, { lang: 'en' }).view, null);
});
