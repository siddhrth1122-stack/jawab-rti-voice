// Final round, 12 Dec 2026 (spec §3.11, AC-146 to AC-175, Appendix T). Engine runs in both modes:
// no-key rule mode, and Claude mode through /api/llm against a local Anthropic stub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startApp, startStub, llmAdapter, transcriptOf, toolUse } from './helpers.js';
import { newSession, handleTranscript, setHasNumber } from '../public/engine/dialogue.js';
import { S } from '../public/engine/strings.js';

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
