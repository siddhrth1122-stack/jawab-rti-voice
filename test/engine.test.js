// Engine tests for the flow acceptance criteria (no-key mode unless stated).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, handleTranscript } from '../public/engine/dialogue.js';
import { S, followupPrompt, GENERIC_NUMBER_LABEL } from '../public/engine/strings.js';
import { AUTHORITIES } from '../public/engine/authorities.js';

const PF_STORY = 'Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi';
const PF_N = { hi: 'क्लेम आईडी', en: 'claim ID' };
const DEVANAGARI = /[ऀ-ॿ]/;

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

test('AC-12: PF story matches pf and asks for claim ID and date, not the office', async () => {
  const { session, view } = await run([PF_STORY]);
  assert.equal(session.case_id, 'pf');
  assert.equal(session.date, null);
  assert.deepEqual(view.promptPairs[0], followupPrompt(['number', 'date'], PF_N));
  assert.equal(view.promptPairs[0].hi, 'कृपया बताइए, आपका क्लेम आईडी क्या है, और आपने आवेदन किस तारीख़ को किया था?');
  assert.ok(!view.promptPairs.some((p) => p.hi.includes('विभाग')));
  assert.deepEqual(view.promptPairs.at(-1), S.pataNahiLine);
});

test('AC-13: every follow-up prompt is shown in Devanagari and the Hindi lines are what is spoken', async () => {
  const { views } = await run(['mera aavedan atka hai bahut din se', 'pata nahi kya hai', 'kuch nahi pata']);
  for (const v of views.filter((x) => x.screen === 'main')) {
    for (const p of v.promptPairs) assert.match(p.hi, DEVANAGARI);
    assert.deepEqual(v.speak, v.promptPairs.map((p) => p.hi));
  }
});

test('AC-14: a fact given in an earlier answer is not asked again', async () => {
  const { session, view } = await run([PF_STORY, 'claim id 123456789 hai']);
  assert.equal(session.number, '123456789');
  assert.deepEqual(view.promptPairs[0], followupPrompt(['date'], PF_N));
});

test('AC-15: after three rounds the app reads back and lists missing facts under Not given', async () => {
  const { session, view } = await run([PF_STORY, 'office gaya tha', 'kuch hua nahi', 'abhi tak kuch nahi']);
  assert.equal(session.rounds_used, 3);
  assert.equal(session.phase, 'readback');
  assert.ok(view.draftHi);
  const out = (await handleTranscript(session, 'theek hai')).view.output;
  assert.equal(out.notGiven.en, 'Not given: claim ID, date applied');
  assert.equal(out.notGiven.hi, 'नहीं बताया गया: क्लेम आईडी, आवेदन की तारीख़');
});

test('AC-16: "pata nahi" / "yaad nahi" marks the asked facts Not given and they are not asked again', async () => {
  const a = await run([PF_STORY, 'pata nahi', 'pata nahi', 'pata nahi']); // AC-167: then the UAN and office prompts (§3.11.5)
  assert.deepEqual(a.session.not_given.sort(), ['date', 'number']);
  assert.equal(a.session.phase, 'readback');
  const b = await run([PF_STORY, 'claim id 98765 hai, tareekh yaad nahi']);
  assert.equal(b.session.number, '98765');
  assert.deepEqual(b.session.not_given, ['date']);
  assert.equal(b.session.phase, 'readback');
});

test('AC-17: a story with only "pension" asks which pension, in one round', async () => {
  const { session, view } = await run(['meri pension teen mahine se nahi aayi']);
  assert.equal(session.rounds_used, 1);
  assert.deepEqual(view.promptPairs[0], S.pension);
  assert.deepEqual(view.promptPairs[1], followupPrompt(['number', 'date'], GENERIC_NUMBER_LABEL));
  assert.deepEqual(view.promptPairs[2], S.pataNahiLine);
  const next = await handleTranscript(session, 'sarkari naukri wali pension hai');
  assert.equal(next.session.case_id, 'civil_pension');
});

test('AC-18: read-back speaks the authority, number, date and each question', async () => {
  const { view } = await run([PF_STORY, 'claim id 123456789 hai', '12 March 2026 ko']);
  const spoken = view.speak.join('\n');
  assert.ok(spoken.includes('पीएफ / पेंशन (EPFO)'));
  assert.ok(spoken.includes('Employees Provident Fund Organisation'));
  assert.ok(spoken.includes('आपका क्लेम आईडी 123456789 है।'));
  assert.ok(spoken.includes('आपने 12 मार्च 2026 को आवेदन किया था।'));
  for (const n of [1, 2, 3, 4]) assert.ok(spoken.includes(`सवाल ${n}:`));
  assert.ok(view.draftHi.includes('सेवा में,'));
});

const READY = [PF_STORY, 'claim id 123456789 hai', '12 March 2026 ko'];

test('AC-19: every D-2 accept phrase moves to the output screen', async () => {
  const { session } = await run(READY);
  const phrases = ['theek hai', 'Thik hai.', 'ठीक है', 'haan', 'हाँ', 'हां ji', 'sahi hai', 'सही है',
    'bilkul', 'बिल्कुल', 'ok', 'okay', 'ओके', 'yes'];
  for (const p of phrases) {
    const r = await handleTranscript(session, p);
    assert.equal(r.view.screen, 'output', p);
  }
});

test('AC-20: "number badlo, number hai 12345" replaces the number in both texts and reads back', async () => {
  const { session } = await run(READY);
  const r = await handleTranscript(session, 'number badlo, number hai 12345');
  assert.equal(r.session.number, '12345');
  assert.ok(r.view.speak.includes('आपका क्लेम आईडी 12345 है।'));
  const out = (await handleTranscript(r.session, 'theek hai')).view.output;
  assert.ok(out.hi.includes('(आवेदन/दावा संख्या: 12345)') && !out.hi.includes('123456789'));
  assert.ok(out.en.includes('(application/claim number: 12345)') && !out.en.includes('123456789'));
});

test('AC-21: "sawal do hatao" removes question 2 and renumbers; the last question cannot be removed', async () => {
  let { session } = await run(READY);
  let r = await handleTranscript(session, 'sawal do hatao');
  session = r.session;
  const out = (await handleTranscript(session, 'ok')).view.output;
  assert.ok(!out.en.includes('names and designations of the officers who handled'));
  assert.match(out.en, /\n2\. The time limit prescribed/);
  assert.match(out.hi, /\n3\. उस समय-सीमा/);
  r = await handleTranscript(session, 'sawal ek hatao');
  r = await handleTranscript(r.session, 'सवाल एक हटाओ');
  assert.deepEqual(r.session.removed_questions.length, 3);
  const refused = await handleTranscript(r.session, 'sawal ek hatao');
  assert.deepEqual(refused.view.promptPairs, [S.refuseLastQuestion]);
  assert.deepEqual(refused.view.speak, [S.refuseLastQuestion.hi]);
  assert.equal(refused.session.removed_questions.length, 3);
});

test('AC-22: an unrecognised reply leaves the draft and plays D-7h; two in a row add the editing note', async () => {
  const { session, view } = await run(READY);
  const r1 = await handleTranscript(session, 'mujhe nahi samajh aaya');
  assert.deepEqual(r1.view.promptPairs, [S.notUnderstood]);
  assert.equal(r1.view.draftHi, view.draftHi);
  assert.equal(r1.view.editNote, false);
  const r2 = await handleTranscript(r1.session, 'kuch aur baat');
  assert.equal(r2.view.editNote, true);
  assert.equal(r2.view.draftHi, view.draftHi);
});

test('AC-32: an empty or one-word story plays D-7b and uses no round', async () => {
  for (const t of ['', '   ', 'PF']) {
    const { session, view } = await run([t]);
    assert.deepEqual(view.promptPairs, [S.notHeard]);
    assert.deepEqual(view.speak, [S.notHeard.hi]);
    assert.equal(session.rounds_used, 0);
  }
  const { session } = await run([PF_STORY, '']);
  assert.equal(session.rounds_used, 1);
});

test('AC-34: no match after three rounds gives the D-7d no-draft screen listing all eight cases', async () => {
  const { session, view } = await run(['mera kaam atka hua hai', 'pata nahi', 'koi office', 'nahi maloom hai']);
  assert.equal(view.screen, 'no_draft');
  assert.equal(view.reason, 'unmatched');
  assert.equal(session.case_id, null);
  assert.equal(view.list.length, 8);
  for (const r of AUTHORITIES) {
    assert.ok(view.message.hi.includes(r.label_hi));
    assert.ok(view.message.en.includes(r.label_en));
  }
  assert.deepEqual(view.speak, [view.message.hi]);
});

test('AC-35: a state keyword with no central keyword gives the D-7e message and no draft', async () => {
  for (const story of ['mera ration card nahi bana', 'मेरा बिजली का बिल गलत है']) {
    const { view } = await run([story]);
    assert.equal(view.screen, 'no_draft');
    assert.deepEqual(view.message, S.stateMatter);
    assert.deepEqual(view.speak, [S.stateMatter.hi]);
  }
  // Q7: lower-case "fir" is not the FIR keyword.
  const { view } = await run(['mera kaam atka hai fir bhi koi jawab nahi']);
  assert.equal(view.screen, 'main');
});

test('AC-36: an English passport story matches passport and the prompts are in Hindi', async () => {
  const { session, view } = await run(['My passport application has been stuck since March']);
  assert.equal(session.case_id, 'passport');
  assert.equal(session.date, null);
  for (const p of view.promptPairs) assert.match(p.hi, DEVANAGARI);
});

test('AC-37: letters outside Devanagari and Latin play D-7f and use no round', async () => {
  const { session, view } = await run(['என் பாஸ்போர்ட் விண்ணப்பம்']);
  assert.deepEqual(view.promptPairs, [S.otherLanguage]);
  assert.equal(session.rounds_used, 0);
  const r = await handleTranscript(newSession(), 'some words here', { detectedLanguage: 'ta' });
  assert.deepEqual(r.view.promptPairs, [S.otherLanguage]);
});

test('AC-38: two cases get the D-7g prompt naming both; the draft covers only the chosen one', async () => {
  const { session, view } = await run(['mera PF aur passport dono atke hain']);
  assert.equal(view.promptPairs[0].hi, 'आपने दो मामले बताए: पीएफ / पेंशन (EPFO) और पासपोर्ट। एक RTI में एक ही मामला होगा। पहले कौन सा?');
  assert.equal(view.promptPairs[0].en, 'You described two cases: PF or pension (EPFO) and Passport. One RTI covers one case. Which first?');
  assert.equal(session.rounds_used, 1);
  let r = await handleTranscript(session, 'pehle passport wala');
  assert.equal(r.session.case_id, 'passport');
  r = await handleTranscript(r.session, 'pata nahi');
  r = await handleTranscript(r.session, 'pata nahi'); // AC-167: the Passport Seva Kendra prompt (§3.11.5)
  const out = (await handleTranscript(r.session, 'theek hai')).view.output;
  assert.ok(out.en.includes('MEA - Consular, Passport & Visa Division (CPV)'));
  assert.ok(!out.en.includes('Provident'));
});
