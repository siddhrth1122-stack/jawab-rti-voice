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
