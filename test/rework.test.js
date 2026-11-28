// 28 Nov priority 1 rework: AC-51 to AC-60, and known issue K2 (assumptions.md "28 Nov change: plan", T1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, handleTranscript } from '../public/engine/dialogue.js';
import { isAccept } from '../public/engine/extract.js';
import { S } from '../public/engine/strings.js';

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
