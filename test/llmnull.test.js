// Bug found 29 Nov with the real model: it returned number: "null" (a string), and the server passed it on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startStub, toolUse } from './helpers.js';
import { handleLlm } from '../server/llm.js';

const facts = (over) => ({ case_ids: ['pf'], pension_unspecified: false, state_matter: false, number: null, date: null,
  dont_know: [], still_missing: ['number', 'date'], prompt_hi: 'x', prompt_en: 'x', ...over });

for (const bogus of ['null', 'NULL', 'None', 'none', 'N/A', '', '  ']) {
  test(`a "${bogus}" number from the model becomes null`, async () => {
    const stub = await startStub(() => toolUse('record_facts', facts({ number: bogus })));
    try {
      const config = { anthropicKey: 'test', anthropicModel: 'm', anthropicBaseUrl: stub.url };
      const r = await handleLlm({ task: 'extract', transcript: 'PF story', context: { case_id: null, candidate_case_ids: [], missing: ['case', 'number', 'date'] } }, config);
      assert.equal(r.status, 200);
      assert.equal(r.body.number, null);
    } finally { await stub.close(); }
  });
}

// Same bug in the correct task, reproduced with the real model on 29 Nov (QA AC-39 FAIL):
// {"op":"set_date","number":"null","date":{...},"case_id":"null","question":null} was rejected as invalid.
test('a correct result with "null" strings for number and case_id is accepted with nulls', async () => {
  const stub = await startStub(() => toolUse('record_correction',
    { op: 'set_date', number: 'null', date: { day: 12, month: 9, year: 2024 }, case_id: 'null', question: null }));
  try {
    const config = { anthropicKey: 'test', anthropicModel: 'm', anthropicBaseUrl: stub.url };
    const r = await handleLlm({ task: 'correct', transcript: 'change the date to 12 September 2024', context: { case_id: 'itr', question_count: 4 } }, config);
    assert.equal(r.status, 200);
    assert.equal(r.body.number, null);
    assert.equal(r.body.case_id, null);
    assert.deepEqual(r.body.date, { day: 12, month: 9, year: 2024 });
  } finally { await stub.close(); }
});
