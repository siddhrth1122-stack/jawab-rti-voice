// D-71: the LLM suggests the office on the information path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { newSession, handleTranscript, acceptDraft, suggestionButtons, pickSuggestion } from '../public/engine/dialogue.js';
import { INFO } from '../public/engine/strings.js';
import { startApp, startStub, toolUse } from './helpers.js';

const INFO_TEXT = 'How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024';
const SUG = 'Ministry of Jal Shakti';
const QS = { questions_en: ['A?'], questions_hi: ['क?'] };
const infoSession = () => ({ ...newSession(), path: 'info' });

async function run(lines, opts = {}) {
  let s = infoSession();
  let r = null;
  let call = null;
  const views = [];
  for (const line of lines) {
    r = await handleTranscript(s, line, { lang: 'en', ...opts, questionsReply: call });
    if (r.questionsCall) call = r.questionsCall;
    s = r.session;
    views.push(r.view);
  }
  return { s, views, call };
}

const llmWith = (suggestion) => async () => ({ ...QS, department_suggestion: suggestion });

test('D-71: a valid suggestion replaces the department prompt with the confirm prompt and two buttons', async () => {
  const { s, views } = await run([INFO_TEXT], { llm: llmWith(SUG) });
  assert.deepEqual(views[0].promptPairs, [{ hi: `क्या यह सही दफ़्तर है? ${SUG}`, en: `Is this the right office? ${SUG}` }]);
  assert.deepEqual(suggestionButtons(s).map((b) => b.pair), [
    { hi: 'हाँ, यही', en: 'Yes, this one' },
    { hi: 'नहीं, दूसरा बताऊँगा', en: "No, I'll name it" },
  ]);
});

test('D-71: "Yes, this one" sets the department and reaches the read-back and output', async () => {
  const { s, call } = await run([INFO_TEXT], { llm: llmWith(SUG) });
  const r = await pickSuggestion(s, 'yes', { lang: 'en', questionsReply: call });
  assert.equal(r.session.phase, 'readback');
  assert.deepEqual(r.session.department, { first: SUG, en: SUG });
  assert.equal(r.session.llm_questions, 'ok');
  const out = acceptDraft(r.session).view.output;
  assert.ok(out.en.includes(`The Central Public Information Officer,\n${SUG}\n`));
});

test('D-71: an accept phrase ("haan", "yes") counts as "Yes, this one"', async () => {
  for (const word of ['haan', 'yes']) {
    const { s } = await run([INFO_TEXT, word], { llm: llmWith(SUG) });
    assert.equal(s.phase, 'readback', word);
    assert.deepEqual(s.department, { first: SUG, en: SUG }, word);
  }
});

test('D-71: "No, I\'ll name it" gives today\'s department prompt', async () => {
  const { s, call } = await run([INFO_TEXT], { llm: llmWith(SUG) });
  const r = await pickSuggestion(s, 'no', { lang: 'en', questionsReply: call });
  assert.deepEqual(r.view.promptPairs, [INFO.department]);
  assert.equal(r.session.department, null);
  assert.deepEqual(suggestionButtons(r.session), []);
});

test('D-71: typing another office uses that office', async () => {
  const { s } = await run([INFO_TEXT, 'Ministry of Finance'], { llm: llmWith(SUG) });
  assert.equal(s.phase, 'readback');
  assert.deepEqual(s.department, { first: 'Ministry of Finance', en: 'Ministry of Finance' });
});

test('D-71: an invalid, Devanagari, too long or state suggestion gives today\'s flow', async () => {
  for (const bad of [null, 42, '', 'Ministry {of} Finance', 'जल शक्ति मंत्रालय', 'A'.repeat(101), 'Bihar Police']) {
    const { s, views } = await run([INFO_TEXT], { llm: llmWith(bad) });
    assert.deepEqual(views[0].promptPairs, [INFO.department], String(bad));
    assert.equal(s.info_asking, 'department', String(bad));
  }
});

test('D-71: no key gives today\'s flow', async () => {
  const { views } = await run([INFO_TEXT], { llm: null });
  assert.deepEqual(views[0].promptPairs, [INFO.department]);
});

test('D-71: the server checks department_suggestion and makes an invalid value null', async () => {
  let reply = null;
  const stub = await startStub(() => toolUse('record_questions', reply));
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  const post = async () => (await fetch(`${app.base}/api/llm`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task: 'questions', transcript: INFO_TEXT }) })).json();
  try {
    reply = { ...QS, department_suggestion: SUG };
    assert.deepEqual(await post(), reply);
    const req = JSON.parse(stub.requests[0].body);
    assert.ok(req.tools[0].input_schema.required.includes('department_suggestion'));
    for (const bad of ['null', 'None', 'N/A', '', 'A'.repeat(101), 'जल शक्ति', "Ministry's office", 'Line\nbreak', 42]) {
      reply = { ...QS, department_suggestion: bad };
      assert.deepEqual(await post(), { ...QS, department_suggestion: null }, String(bad));
    }
  } finally {
    await app.close();
    await stub.close();
  }
});

test('D-72: a bare "no", "nahi", "nahin" or "नहीं" at the confirm is "No, I\'ll name it", never a department', async () => {
  for (const word of ['no', 'No.', 'nahi', 'NAHIN!', 'नहीं']) {
    const { s, views } = await run([INFO_TEXT, word], { llm: llmWith(SUG) });
    assert.deepEqual(views[1].promptPairs, [INFO.department], word);
    assert.equal(s.department, null, word);
    assert.equal(s.info_asking, 'department', word);
  }
});

// Review 30 Nov night, non-blocking 1 and 4.
test('D-73: a yes-word followed by an office name uses his office, not the suggestion', async () => {
  for (const t of ['Haan, Ministry of Finance', 'ok Ministry of Finance']) {
    const { s } = await run([INFO_TEXT, t], { llm: llmWith(SUG) });
    assert.notEqual(s.department && s.department.en, SUG, t);
  }
  const { s } = await run([INFO_TEXT, 'haan theek hai'], { llm: llmWith(SUG) });
  assert.equal(s.department.en, SUG);
});

test('D-73: a punctuation-only suggestion gives today\'s flow', async () => {
  for (const bad of ['.', '-', '()']) {
    const { views } = await run([INFO_TEXT], { llm: llmWith(bad) });
    assert.deepEqual(views[0].promptPairs, [INFO.department], bad);
  }
});
