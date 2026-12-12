// 29 Nov walkthrough fixes (D-51 to D-59): the engine parts of AC-97 to AC-105.
// The DOM parts (order, sizes, scroll, buttons) are reproduced by browser steps (assumptions.md A.15).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  newSession, handleTranscript, setHasNumber, dontHave, dontHaveButtons, casePanel,
} from '../public/engine/dialogue.js';
import { S, FRAMES, readbackNext } from '../public/engine/strings.js';
import { readbackScript, buildOutput } from '../public/engine/template.js';
import { splitSentences, speechWatchdogMs } from '../public/engine/extract.js';
import { rowById } from '../public/engine/authorities.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const PF_STORY = 'Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi';
const ALLOWED = /^[A-Za-z0-9,.\-_()/@:&?\\% \n]*$/;
const NOW = new Date('2026-11-29T12:00:00+05:30');

async function run(lines, first = newSession(), opts = {}) {
  let session = first;
  let view = null;
  for (const line of lines) {
    const r = await handleTranscript(session, line, { now: NOW, ...opts });
    session = r.session;
    view = r.view;
  }
  return { session, view };
}

test('D-53, D-54, D-56, D-57, D-58: the new strings are word for word from docs/decisions.md', async () => {
  const doc = await read('docs/decisions.md');
  const has = (a, b) => assert.ok(doc.includes(`${a} / ${b}`), `${a} / ${b}`);
  has(S.dontHaveOne.hi, S.dontHaveOne.en);
  has(S.readbackCloseEn.en, S.readbackCloseEn.hi);
  has(S.readbackNextEn.en, S.readbackNextEn.hi);
  has(S.yearQuestion.hi, S.yearQuestion.en);
  has(S.dontHaveYear.hi, S.dontHaveYear.en);
  has(rowById('pf').label_hi, rowById('pf').label_en);
  has(S.statePortal.hi, S.statePortal.en);
  const hiNo = readbackNext('hi', true);
  assert.ok(hiNo.hi.includes("'तारीख़ बदलो'") && doc.includes("'तारीख़ बदलो' / 'tareekh badlo'"));
  assert.ok(hiNo.en.includes("'tareekh badlo'"));
});

// ---- D-51 ----

test('AC-97: long text is split into one utterance per sentence, at । . ? !', () => {
  assert.deepEqual(splitSentences('पहला वाक्य। दूसरा? Third one. Fourth!'), ['पहला वाक्य।', 'दूसरा?', 'Third one.', 'Fourth!']);
  assert.deepEqual(splitSentences('One sentence only'), ['One sentence only']);
  assert.deepEqual(splitSentences(S.opening.hi).length, 2);
});

test('AC-97: watchdog is characters x 90 ms + 3 s, at most 25 s', () => {
  assert.equal(speechWatchdogMs('abcde'), 5 * 90 + 3000);
  assert.equal(speechWatchdogMs('x'.repeat(300)), 25000);
});

// ---- D-53 ----

test('AC-99: after "No", the number is never "Not given"; summary and panel say "Don\'t have one"; Ready is Yes', async () => {
  const no = setHasNumber(newSession(), 'no');
  const { session } = await run([PF_STORY, '12 March 2026 ko aavedan kiya tha', 'pata nahi', 'pata nahi'], no); // AC-167: UAN and office prompts
  assert.equal(session.phase, 'readback');
  const panel = casePanel(session);
  assert.deepEqual(panel[3].value, { pair: S.dontHaveOne, chip: null });
  const out = buildOutput({ ...session, accepted: true });
  assert.equal(out.notGiven, null);
  assert.equal(out.summary[2].notGiven, false);
  assert.deepEqual(out.summary[2].lines, ['नहीं है', "Don't have one"]);
  assert.equal(out.ready, true);
  // a number added at read-back is shown as usual
  const fix = await handleTranscript(session, 'number badlo, number hai 12345');
  assert.deepEqual(casePanel(fix.session)[3].value, { text: '12345' });
});

test('AC-99 guard: after "Yes" and the don\'t-have tap, the number is still "Not given"', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const { session } = await run([PF_STORY], yes);
  const r = dontHave(dontHave(session, 'number').session, 'date');
  const out = buildOutput({ ...r.session, accepted: true });
  assert.equal(out.summary[2].notGiven, true);
  assert.ok(out.notGiven.en.includes('claim ID'));
  assert.deepEqual(casePanel(r.session)[3].value.pair, S.notGivenShort);
});

// ---- D-54 ----

test('AC-100: English-mode read-back lines; Hindi "No" example is tareekh badlo', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const { session } = await run([`${PF_STORY}. Claim number 123456789, 12 March 2026 ko aavedan kiya tha`], yes);
  assert.equal(session.phase, 'readback');
  const en = readbackScript(session, 'en');
  assert.deepEqual(en.pairs.at(-1), S.readbackCloseEn);
  assert.equal(en.spoken.at(-1), "If everything is right, say 'yes'. If something needs changing, tell me.");
  assert.deepEqual(readbackScript(session, 'hi').pairs.at(-1), S.readbackClose);
  assert.equal(readbackNext('en', false).en, "Now: if it is right, tap the button and say 'yes', or type it. To change something, say or type it, for example 'change the date'.");
  assert.deepEqual(readbackNext('en', true), S.readbackNextEn);
  assert.deepEqual(readbackNext('hi', false), FRAMES.readback.next);
  assert.equal(readbackNext('hi', true).hi, FRAMES.readback.next.hi.replace("'नंबर बदलो'", "'तारीख़ बदलो'"));
  assert.equal(readbackNext('hi', true).en, FRAMES.readback.next.en.replace("'number badlo'", "'tareekh badlo'"));
});

// ---- D-56 ----

test('AC-102: a month without a year leads to the year question before the read-back', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const { session, view } = await run([`${PF_STORY}. Claim number 123456789`, 'March mein aavedan kiya tha'], yes);
  assert.deepEqual(session.date, { day: null, month: 3, year: null });
  assert.equal(session.phase, 'followup');
  assert.deepEqual(session.last_asked, ['year']);
  assert.deepEqual(view.promptPairs[0], S.yearQuestion);
  assert.deepEqual(dontHaveButtons(session), [{ fact: 'year', pair: S.dontHaveYear }]);
  const r = await handleTranscript(session, '2025', { now: NOW });
  assert.equal(r.session.phase, 'readback');
  assert.deepEqual(r.session.date, { day: null, month: 3, year: 2025 });
  const out = buildOutput({ ...r.session, accepted: true });
  assert.ok(out.en.includes('in March 2025') && out.hi.includes('मार्च 2025 में'));
  assert.match(out.en, ALLOWED);
});

test('AC-102: no year in the read-back while it is asked; a year after this year or before 2000 is asked again', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const { session } = await run([`${PF_STORY}. Claim number 123456789`, 'March mein aavedan kiya tha'], yes);
  for (const bad of ['2027', '1999']) {
    const r = await handleTranscript(session, bad, { now: NOW });
    assert.equal(r.session.phase, 'followup', bad);
    assert.deepEqual(r.session.last_asked, ['year']);
    assert.equal(r.session.date.year, null);
  }
  const ok = await handleTranscript(session, 'saal 2026 tha', { now: NOW });
  assert.equal(ok.session.date.year, 2026);
});

test('AC-102: "I don\'t remember the year" keeps the month, lists the year under Not given, Ready unchanged', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const { session } = await run([`${PF_STORY}. Claim number 123456789`, 'March mein aavedan kiya tha'], yes);
  const r = dontHave(session, 'year');
  assert.equal(r.session.phase, 'readback');
  const script = readbackScript(r.session, 'en');
  assert.ok(script.spoken.includes('You applied in March.'));
  const out = buildOutput({ ...r.session, accepted: true });
  assert.ok(out.en.includes('a PF claim in March (application') && !/March \d/.test(out.en));
  assert.equal(out.notGiven.en, 'Not given: year applied');
  assert.equal(out.ready, true);
  // saying "pata nahi" does the same
  const said = await handleTranscript(session, 'pata nahi', { now: NOW });
  assert.equal(said.session.phase, 'readback');
  assert.ok(said.session.not_given.includes('year'));
});

test('AC-102: a story with the month and year is not asked the year; the year stays out of the LLM context', async () => {
  const yes = setHasNumber(newSession(), 'yes');
  const contexts = [];
  const llm = async (task, t, context) => { contexts.push(context); throw new Error('down'); };
  const { session } = await run([`${PF_STORY}. Claim number 123456789`, 'March mein aavedan kiya tha', '2025'], yes, { llm });
  assert.equal(session.phase, 'readback');
  for (const c of contexts) {
    assert.ok(!c.missing.includes('year') && !c.last_asked.includes('year'));
  }
  const full = await run([`${PF_STORY}. Claim number 123456789, March 2025 mein aavedan kiya tha`], yes);
  assert.equal(full.session.phase, 'readback');
});

// ---- D-57 ----

test('AC-103: the EPFO label is "PF or pension (EPFO)"; the template text is unchanged', async () => {
  const pf = rowById('pf');
  assert.equal(pf.label_hi, 'पीएफ / पेंशन (EPFO)');
  assert.equal(pf.label_en, 'PF or pension (EPFO)');
  assert.equal(pf.service_en, 'a PF claim');
  assert.equal(pf.public_authority, 'Employees Provident Fund Organisation');
});

// ---- D-58 ----

test('AC-104: the state-matter view carries the D-58 line, and it is not spoken', async () => {
  for (const lang of ['hi', 'en']) {
    const { view } = await run(['mera ration card abhi tak nahi bana'], newSession(), { lang });
    assert.equal(view.screen, 'no_draft');
    assert.deepEqual(view.note, S.statePortal);
    assert.deepEqual(view.speak, [S.stateMatter[lang]]);
  }
  const { view } = await run(['mera kuch aur mamla hai koi jawab nahi'], newSession());
  assert.ok(!view.note);
});
