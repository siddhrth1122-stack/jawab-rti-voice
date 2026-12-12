// LLM mode against a local Anthropic stub: AC-39 and AC-40.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startApp, startStub, closedPort, llmAdapter, transcriptOf, toolUse } from './helpers.js';
import { newSession, handleTranscript, LLM_TIMEOUT_MS } from '../public/engine/dialogue.js';
import { S } from '../public/engine/strings.js';
import { renderDraft } from '../public/engine/template.js';

const PF_STORY = 'Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi';
const LLM_PROMPT = { hi: 'कृपया अपना क्लेम आईडी और आवेदन की तारीख़ बताइए।', en: 'Please tell me your claim ID and the date you applied.' };

function extract(over) {
  return {
    case_ids: [], pension_unspecified: false, state_matter: false, number: null, date: null,
    dont_know: [], still_missing: [], prompt_hi: '', prompt_en: '', ...over,
  };
}

// A well-behaved Claude: returns what a correct extraction of each test transcript would be.
function claude(req) {
  const body = JSON.parse(req.body);
  const t = transcriptOf(req.body);
  const missing = JSON.parse(body.messages[0].content.split('Context (JSON): ')[1].split('\n')[0]).missing;
  if (body.tools[0].name === 'record_correction') {
    const none = { op: 'none', number: null, date: null, case_id: null, question: null };
    if (t.includes('12345')) return toolUse('record_correction', { ...none, op: 'set_number', number: '12345' });
    if (t.includes('sawal do hatao')) return toolUse('record_correction', { ...none, op: 'remove_question', question: 2 });
    return toolUse('record_correction', none);
  }
  let x = extract({ still_missing: missing });
  if (t === PF_STORY) x = extract({ case_ids: ['pf'], still_missing: ['number', 'date'], prompt_hi: LLM_PROMPT.hi, prompt_en: LLM_PROMPT.en });
  if (t.includes('123456789')) x = extract({ number: '123456789', still_missing: ['date'], prompt_hi: 'आवेदन की तारीख़ बताइए।', prompt_en: 'Tell me the date you applied.' });
  if (t.includes('12 March 2026')) x = extract({ date: { day: 12, month: 3, year: 2026 } });
  if (t.includes('bhool gaya')) x = extract({ number: '777777', still_missing: ['date'], prompt_hi: 'तारीख़?', prompt_en: 'Date?' });
  if (t.includes('passport dono')) x = extract({ case_ids: ['pf', 'passport'], still_missing: missing });
  if (t.includes('pehle passport')) x = extract({ case_ids: ['passport'], still_missing: ['number', 'date'], prompt_hi: 'नंबर और तारीख़?', prompt_en: 'Number and date?' });
  return toolUse('record_facts', x);
}

async function setup() {
  const stub = await startStub(claude);
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  return { stub, app, llm: llmAdapter(app.base), close: async () => { await app.close(); await stub.close(); } };
}

async function run(lines, llm, opts = {}) {
  let session = newSession();
  let view;
  for (const l of lines) ({ session, view } = await handleTranscript(session, l, { llm, ...opts }));
  return { session, view };
}

test('AC-39: LLM mode passes AC-12, AC-14, AC-15, AC-19, AC-20, AC-23 to AC-26 and AC-38', async () => {
  const { stub, app, llm, close } = await setup();
  try {
    // AC-12: pf row; first prompt asks for claim ID and date, not the office.
    let r = await run([PF_STORY], llm);
    assert.equal(r.session.case_id, 'pf');
    assert.equal(r.session.date, null);
    assert.deepEqual(r.view.promptPairs, [LLM_PROMPT, S.pataNahiLine]);
    // AC-14: a fact given is not asked again.
    r = await run([PF_STORY, 'claim id 123456789 hai'], llm);
    assert.equal(r.session.number, '123456789');
    assert.deepEqual(r.session.last_asked, ['date']);
    // Grounding: a number that is not in the transcript is dropped.
    r = await run([PF_STORY, 'number bhool gaya'], llm);
    assert.equal(r.session.number, null);
    // AC-15: three rounds, then read-back with Not given.
    r = await run([PF_STORY, 'kuch nahi hua', 'abhi bhi kuch nahi', 'aur kuch nahi'], llm);
    assert.equal(r.session.phase, 'readback');
    assert.equal(r.session.rounds_used, 3);
    // AC-19, AC-20, AC-23 to AC-26.
    r = await run([PF_STORY, 'claim id 123456789 hai', '12 March 2026 ko', 'number badlo, number hai 12345', 'sawal do hatao', 'theek hai'], llm);
    const out = r.view.output;
    assert.equal(r.view.screen, 'output');
    assert.deepEqual(out.hi, renderDraft({ ...newSession(), case_id: 'pf', number: '12345', date: { day: 12, month: 3, year: 2026 }, removed_questions: [2], status: 'pending' }).hi); // AC-167: "atka" is pending (§3.11.2)
    assert.ok(out.en.includes('on 12 March 2026 (application/claim number: 12345)'));
    assert.ok(!out.en.includes('names and designations of the officers who handled'));
    assert.equal(out.public_authority, 'Employees Provident Fund Organisation');
    assert.equal(out.ready, true);
    // AC-38: fixed D-7g prompt; draft covers only the chosen case.
    r = await run(['mera PF aur passport dono atke hain'], llm);
    assert.equal(r.view.promptPairs[0].en, 'You described two cases: PF or pension (EPFO) and Passport. One RTI covers one case. Which first?');
    r = await run(['mera PF aur passport dono atke hain', 'pehle passport wala'], llm);
    assert.equal(r.session.case_id, 'passport');

    // The upstream request: model, headers, forced tool, no temperature.
    const req = stub.requests[0];
    const body = JSON.parse(req.body);
    assert.equal(req.url, '/v1/messages');
    assert.equal(req.headers['anthropic-version'], '2023-06-01');
    assert.ok(req.headers['x-api-key']);
    assert.equal(body.model, 'claude-haiku-5-5');
    assert.equal(body.tool_choice.type, 'tool');
    assert.equal('temperature' in body, false);
    assert.ok(app.logs.some((l) => l.includes('/api/llm 200') && l.includes('outcome=ok')));
  } finally {
    await close();
  }
});

test('AC-40: Claude unreachable gives 502 and the flow completes in rule-based mode', async () => {
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: `http://127.0.0.1:${await closedPort()}` });
  try {
    const res = await fetch(`${app.base}/api/llm`, {
      method: 'POST', body: JSON.stringify({ task: 'extract', transcript: 'test', context: { case_id: null, candidate_case_ids: [], missing: ['case'] } }),
    });
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'llm_failed' });
    assert.ok(app.logs.some((l) => l.includes('outcome=network')));
    const r = await run([PF_STORY, 'claim id 123456789 hai', '12 March 2026 ko', 'theek hai'], llmAdapter(app.base));
    assert.equal(r.view.screen, 'output');
    assert.equal(r.view.output.ready, true);
  } finally {
    await app.close();
  }
});

test('AC-40: Claude slower than the limit is aborted by the server and reported as 502', async () => {
  const stub = await startStub(() => new Promise((resolve) => setTimeout(() => resolve({ status: 500, body: {} }), 20000)));
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  try {
    const t0 = Date.now();
    const res = await fetch(`${app.base}/api/llm`, {
      method: 'POST', body: JSON.stringify({ task: 'extract', transcript: 'test', context: { case_id: null, candidate_case_ids: [], missing: ['case'] } }),
    });
    const ms = Date.now() - t0;
    assert.equal(res.status, 502);
    assert.ok(ms >= 13500 && ms < 15000, `took ${ms} ms`);
    assert.ok(app.logs.some((l) => l.includes('outcome=timeout')));
  } finally {
    await app.close();
    await stub.close();
  }
});

test('AC-40: the browser engine falls back to rule-based when the LLM call does not answer in time', async () => {
  assert.equal(LLM_TIMEOUT_MS, 15000);
  const never = () => new Promise(() => {});
  const r = await run([PF_STORY], never, { llmTimeoutMs: 50 });
  assert.equal(r.session.case_id, 'pf');
  assert.equal(r.view.promptPairs[0].hi, 'कृपया बताइए, आपका क्लेम आईडी क्या है, और आपने आवेदन किस तारीख़ को किया था?');
});
