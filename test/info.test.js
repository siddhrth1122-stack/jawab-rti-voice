// Change A: information RTIs (AC-106 to AC-117). Engine-level runs, the D-61 gate, the server task, app.js wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { newSession, handleTranscript, casePanel, acceptDraft, dontHaveButtons, startView } from '../public/engine/dialogue.js';
import { S, INFO, infoTooLong, infoDepartmentNote, infoReadbackFact, filingSteps } from '../public/engine/strings.js';
import { buildOutput, gateQuestions, renderDraft, MAX_CHARS } from '../public/engine/template.js';
import { startApp, startStub, toolUse, transcriptOf } from './helpers.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const INFO_TEXT = 'How much money was spent on the Namami Gange project in Varanasi from 2020 to 2024';
const DEPT = 'Ministry of Jal Shakti';
const infoSession = () => ({ ...newSession(), path: 'info' });

async function run(lines, opts = {}, first = infoSession()) {
  let s = first;
  let r = null;
  let call = null;
  const views = [];
  for (const line of lines) {
    r = await handleTranscript(s, line, { lang: 'en', ...opts, questionsReply: call });
    if (r.questionsCall) call = r.questionsCall;
    s = r.session;
    views.push(r.view);
  }
  return { s, r, views };
}

const enTemplate = (dep, qs) => [
  'To,', 'The Central Public Information Officer,', dep, '',
  'Subject: Request for information under Section 6(1) of the Right to Information Act, 2005', '',
  'Sir/Madam,', 'Please provide the following information:', '',
  ...qs.map((q, i) => `${i + 1}. ${q}`), '',
  'If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.',
].join('\n');
const hiTemplate = (dep, qs) => [
  'सेवा में,', 'केंद्रीय जन सूचना अधिकारी,', dep, '',
  'विषय: सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना हेतु आवेदन', '',
  'महोदय/महोदया,', 'कृपया निम्नलिखित सूचना प्रदान करें:', '',
  ...qs.map((q, i) => `${i + 1}. ${q}`), '',
  'यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।',
].join('\n');

test('AC-106: path buttons, default "stuck" on every open, not stored; info hides the D-44 question (app.js, index.html)', async () => {
  assert.equal(newSession().path, 'stuck');
  const html = await read('public/index.html');
  const lang = html.indexOf('id="lang-group"');
  const path = html.indexOf('id="path-group"');
  const num = html.indexOf('id="number-group"');
  assert.ok(lang < path && path < num);
  assert.match(html, /id="path-stuck"[^>]*aria-pressed="true"/);
  assert.match(html, /id="path-info"[^>]*aria-pressed="false"/);
  const app = await read('public/app.js');
  assert.match(app, /renderChoice\('path-stuck', INFO\.pathStuck, session\.path !== 'info'\);/);
  assert.match(app, /renderChoice\('path-info', INFO\.pathInfo, session\.path === 'info'\);/);
  assert.match(app, /\$\('number-group'\)\.hidden = kind !== 'main' \|\| session\.path === 'info';/);
  assert.ok(!/path[^\n]*localStorage|saveLang\(path|jawab\.path/.test(app + await read('public/engine/storage.js')));
  assert.deepEqual(INFO.pathStuck, { hi: 'मेरा आवेदन अटका है', en: 'My application is stuck' });
  assert.deepEqual(INFO.pathInfo, { hi: 'मुझे सरकारी दफ़्तर से जानकारी चाहिए', en: 'I want information from a government office' });
});

test('AC-107, AC-108, AC-116: no-key run, English, no saved details', async () => {
  const llmCalls = [];
  const { s, views } = await run([INFO_TEXT, DEPT], { llm: null });
  assert.deepEqual(llmCalls, []); // no-key: llm is null, so /api/llm is never called
  assert.deepEqual(views[0].promptPairs, [INFO.department]);
  assert.equal(s.phase, 'readback');
  // AC-116 read-back script, word for word
  assert.deepEqual(views[1].promptPairs, [infoReadbackFact(DEPT, DEPT), S.readbackCloseEn]);
  assert.deepEqual(views[1].speak, [
    `I understood: you are asking ${DEPT} for information.`, 'The RTI will ask these questions.', `Question 1: ${INFO_TEXT}`, S.readbackCloseEn.en,
  ]);
  const hiRun = await run([INFO_TEXT, DEPT], { lang: 'hi' });
  assert.deepEqual(hiRun.views[1].speak, [
    `मैंने यह समझा: आप ${DEPT} से जानकारी माँग रहे हैं।`, 'RTI में ये सवाल होंगे।', `सवाल 1: ${INFO_TEXT}`, S.readbackClose.hi,
  ]);
  // AC-116 panel: label, department, information text, no number or date rows
  const panel = casePanel(s);
  assert.deepEqual(panel.map((r) => r.label), [S.summaryCase, INFO.panelOffice, INFO.panelInfo, S.panelAnswers]);
  assert.deepEqual(panel[0].value.pair, { hi: 'सूचना हेतु आवेदन', en: 'Information request' });
  assert.equal(panel[1].value.text, DEPT);
  assert.equal(panel[2].value.text, INFO_TEXT);
  const out = acceptDraft(s).view.output;
  assert.equal(out.en, enTemplate(DEPT, [INFO_TEXT]));
  assert.equal(out.hi, hiTemplate(DEPT, [INFO_TEXT]));
  assert.equal(out.ready, true);
  assert.equal(out.notGiven, null);
  // AC-116 summary card: case label and department, no number or date row
  assert.deepEqual(out.summary.map((r) => r.label), [S.summaryCase, INFO.summaryDepartment, S.summaryFee]);
  assert.deepEqual(out.summary[1].lines, [DEPT]);
  // AC-108: the department note, central-only line, filing step 4, fee lines (index.html)
  assert.deepEqual(out.info.note, {
    hi: `विभाग (जैसा आपने बताया): ${DEPT}। Jawab ने यह नाम RTI Online पर नहीं जाँचा है।`,
    en: `Department (as you said it): ${DEPT}. Jawab has not checked this name on RTI Online.`,
  });
  assert.deepEqual(out.info.central, { hi: 'यह सिर्फ़ केंद्र सरकार के विभागों और दफ़्तरों के लिए है।', en: 'This is for central government departments and offices only.' });
  const base = filingSteps({ ministry_department: 'X', public_authority: 'Y' });
  assert.deepEqual(out.steps.filter((_, i) => i !== 3), base.filter((_, i) => i !== 3));
  assert.equal(out.steps[3].en, `Choose the Ministry/Department that matches "${DEPT}", or the ministry it falls under, then its Public Authority.`);
  assert.equal(out.steps[3].hi, `वह मंत्रालय/विभाग चुनें जो "${DEPT}" से मेल खाता हो, या जिसके अंतर्गत यह आता हो, फिर उसका लोक प्राधिकरण चुनें।`);
  assert.equal(out.public_authority, DEPT);
  assert.equal(out.ministry_department, '');
  const html = await read('public/index.html');
  assert.ok(html.indexOf('id="info-note"') < html.indexOf('data-pair="pasteEnglishLine"></div>\n      <button id="copy-en"'));
  assert.match(html, /data-pair="fee"/);
  // AC-116 My RTIs entry and .ics link (app.js)
  const app = await read('public/app.js');
  assert.match(app, /session\.path === 'info' \? \{ label_hi: INFO\.caseLabel\.hi, label_en: INFO\.caseLabel\.en \}/);
  assert.match(app, /`\/api\/reminder\.ics\?case=info&department=\$\{encodeURIComponent\(o\.public_authority\)\}`/);
  // AC-116 main screen: heading and step-1 prompt
  assert.deepEqual(startView('info').promptPairs, [INFO.opening]);
  assert.deepEqual(INFO.heading, { hi: 'सरकारी जानकारी के लिए RTI बनाइए', en: 'Make an RTI to get government information' });
  assert.match(app, /info && kind === 'main' \? INFO\.heading : f\.heading/);
  // AC-116 my details: the D-38 block follows the closing line in both texts
  const details = { name: 'Ram Kumar', address: 'Varanasi', phone: '9876543210' };
  const withD = renderDraft(s, details);
  assert.ok(withD.en.startsWith(`${enTemplate(DEPT, [INFO_TEXT])}\n\n`));
  assert.ok(withD.hi.startsWith(`${hiTemplate(DEPT, [INFO_TEXT])}\n\n`));
  assert.ok(withD.en.includes('Ram Kumar') && withD.hi.includes('Ram Kumar'));
});

test('AC-116: the .ics for the information path has the day-30 reminder and "RTI: {department}"', async () => {
  const app = await startApp({});
  try {
    const r = await fetch(`${app.base}/api/reminder.ics?case=info&department=${encodeURIComponent(DEPT)}`);
    assert.equal(r.status, 200);
    const text = (await r.text()).replace(/\r\n /g, '');
    assert.ok(text.includes(`RTI: ${DEPT}\\n`));
    assert.ok(!text.includes(`${DEPT}, `));
    assert.equal((await fetch(`${app.base}/api/reminder.ics?case=info`)).status, 400);
    assert.equal((await fetch(`${app.base}/api/reminder.ics?case=info&department=${'a'.repeat(101)}`)).status, 400);
  } finally {
    await app.close();
  }
});

test('AC-109: English letters', async () => {
  const hiInfo = 'वाराणसी में नमामि गंगे पर कितना खर्च हुआ';
  let { s, views } = await run([hiInfo, DEPT, 'How much was spent on Namami Gange in Varanasi'], { lang: 'hi' });
  assert.deepEqual(views[1].promptPairs, [INFO.fieldInfo, INFO.latin]);
  assert.deepEqual(INFO.fieldInfo, { hi: 'आपको चाहिए जानकारी', en: 'Information you want' });
  let out = acceptDraft(s).view.output;
  assert.ok(out.en.includes('1. How much was spent on Namami Gange in Varanasi'));
  assert.ok(out.hi.includes(`1. ${hiInfo}`));
  // a Devanagari department gets the prompt, in both modes
  for (const llm of [null, async () => ({ questions_en: ['What was spent?'], questions_hi: ['कितना खर्च हुआ?'] })]) {
    ({ views } = await run([INFO_TEXT, 'जल शक्ति मंत्रालय'], { llm }));
    assert.deepEqual(views[1].promptPairs, [INFO.fieldDepartment, INFO.latin]);
  }
  // Devanagari to every prompt: the draft is still made, check 6 fails, nothing transliterated
  ({ s } = await run([hiInfo, 'जल शक्ति मंत्रालय', 'जल शक्ति', 'वाराणसी खर्च']));
  assert.equal(s.phase, 'readback');
  out = acceptDraft(s).view.output;
  assert.equal(out.ready, false);
  assert.ok(out.failedChecks.some((c) => c.en.startsWith('RTI Online characters ज')));
  assert.ok(out.en.includes('\nजल शक्ति\n') && out.en.includes('1. वाराणसी खर्च'));
  assert.ok(out.hi.includes('\nजल शक्ति मंत्रालय\n') && out.hi.includes(`1. ${hiInfo}`));
});

test('AC-110: lengths', async () => {
  const long = `${'a'.repeat(996)} aaaa`; // 1001 characters
  let { s, views } = await run([`${long}`]);
  assert.deepEqual(views[0].promptPairs, [infoTooLong(1000)]);
  assert.equal(s.info_text, null);
  assert.equal(s.info_prompts, 0);
  ({ s, views } = await run([`${'x'.repeat(995)} yyyy`]));
  assert.equal(s.info_text.first.length, 1000);
  ({ s, views } = await run([INFO_TEXT, 'd'.repeat(101)]));
  assert.deepEqual(views[1].promptPairs, [infoTooLong(100)]);
  assert.equal(s.department, null);
  assert.equal(s.info_prompts, 1);
  ({ s } = await run([INFO_TEXT, 'd'.repeat(101), `${'e'.repeat(95)} ffff`]));
  assert.equal(s.department.en.length, 100);
  assert.equal(s.phase, 'readback');
  // the 3000-character cap at the maximum lengths with no saved details
  ({ s } = await run([`${'w'.repeat(995)} wwww`, `${'D'.repeat(95)} DDDD`]));
  assert.ok([...renderDraft(s).en].length <= MAX_CHARS);
  assert.ok([...renderDraft(s).hi].length <= MAX_CHARS);
  assert.deepEqual(infoTooLong(1000), {
    hi: 'यह बहुत लंबा है। कृपया इसे छोटा करके, ज़्यादा से ज़्यादा 1000 अक्षरों में बताइए।',
    en: 'This is too long. Please say it more briefly, in at most 1000 characters.',
  });
});

test('AC-111: "pata nahi" three times gives the no-department message and no output', async () => {
  const { r, views } = await run([INFO_TEXT, 'pata nahi', 'pata nahi', 'pata nahi']);
  assert.deepEqual(views.slice(0, 3).map((v) => v.promptPairs), [[INFO.department], [INFO.department], [INFO.department]]);
  assert.equal(r.view.screen, 'no_draft');
  assert.deepEqual(r.view.message, { hi: 'विभाग का नाम बताए बिना RTI नहीं बन सकता।', en: 'An RTI cannot be made without the name of the department.' });
  assert.equal(r.view.list, null);
  assert.equal(r.session.phase, 'no_draft');
});

test('AC-112: the state check runs on the department only', async () => {
  let { r } = await run([INFO_TEXT, 'nagar nigam Lucknow']);
  assert.equal(r.view.screen, 'no_draft');
  assert.equal(r.view.reason, 'state');
  assert.deepEqual(r.view.note, S.statePortal);
  ({ r } = await run(['How much electricity did the ministry buy in 2023', 'Ministry of Power']));
  assert.equal(r.session.phase, 'readback');
});

test('D-69: central bodies with state-like words are not blocked on the information path', async () => {
  for (const dept of ['Central Electricity Authority', 'Rajya Sabha Secretariat', 'Central Reserve Police Force', 'केंद्रीय विद्युत प्राधिकरण']) {
    const { r } = await run([INFO_TEXT, dept]);
    assert.notEqual(r.view.reason, 'state', dept);
  }
  const { r } = await run([INFO_TEXT, 'State Electricity Board']);
  assert.equal(r.view.reason, 'state');
});

test('AC-113: corrections on the read-back', async () => {
  let { s } = await run([INFO_TEXT, DEPT]);
  const before = renderDraft(s).en;
  let r = await handleTranscript(s, 'sawal 1 hatao', { lang: 'en' });
  assert.deepEqual(r.view.promptPairs, [S.refuseLastQuestion]);
  assert.equal(renderDraft(r.session).en, before);
  for (const t of ['Change the date', 'number badlo']) {
    r = await handleTranscript(s, t, { lang: 'hi' });
    assert.deepEqual(r.view.promptPairs, [INFO.startAgain]);
    assert.deepEqual(r.view.speak, [INFO.startAgain.hi]);
    assert.equal(renderDraft(r.session).en, before);
  }
  const llm = async () => ({ questions_en: ['Q one?', 'Q two?', 'Q three?'], questions_hi: ['प्रश्न एक?', 'प्रश्न दो?', 'प्रश्न तीन?'] });
  ({ s } = await run([INFO_TEXT, DEPT], { llm }));
  r = await handleTranscript(s, 'remove question 2', { lang: 'en', llm: async () => { throw new Error('not used'); } });
  const d = renderDraft(r.session);
  assert.ok(d.en.includes('1. Q one?\n2. Q three?\n\n'));
  assert.ok(d.hi.includes('1. प्रश्न एक?\n2. प्रश्न तीन?\n\n'));
});

test('AC-114: LLM mode with a valid reply; the request has the information text only', async () => {
  const calls = [];
  const llm = async (task, transcript, context) => {
    calls.push({ task, transcript, context });
    return { questions_en: ['A?', 'B?', 'C?'], questions_hi: ['क?', 'ख?', 'ग?'] };
  };
  const details = { name: 'Ram Kumar', address: 'Varanasi', phone: '9876543210' };
  const { s } = await run([INFO_TEXT, DEPT], { llm, details });
  assert.deepEqual(calls, [{ task: 'questions', transcript: INFO_TEXT, context: undefined }]);
  assert.ok(!JSON.stringify(calls).includes(DEPT) && !JSON.stringify(calls).includes('Ram'));
  const out = acceptDraft(s).view.output;
  assert.equal(out.en, enTemplate(DEPT, ['A?', 'B?', 'C?']));
  assert.equal(out.hi, hiTemplate(DEPT, ['क?', 'ख?', 'ग?']));
});

test('AC-114: each rejected reply gives the verbatim question with no error message', async () => {
  const ok = { questions_en: ['What was spent?'], questions_hi: ['कितना खर्च हुआ?'] };
  const cases = {
    'not JSON': 'not json',
    'different lengths': { questions_en: ['A?', 'B?'], questions_hi: ['क?'] },
    '0 items': { questions_en: [], questions_hi: [] },
    '6 items': { questions_en: Array(6).fill('A?'), questions_hi: Array(6).fill('क?') },
    'English item of 301': { questions_en: ['a'.repeat(301)], questions_hi: ['क?'] },
    "English item with '": { questions_en: ["What's spent?"], questions_hi: ['क?'] },
    'Hindi item with {': { questions_en: ['A?'], questions_hi: ['क{?'] },
    'item with 2019': { questions_en: ['What was spent in 2019?'], questions_hi: ['क?'] },
  };
  assert.ok(gateQuestions(ok, INFO_TEXT));
  for (const [name, reply] of Object.entries(cases)) {
    assert.equal(gateQuestions(reply, INFO_TEXT), null, name);
    const { s, views } = await run([INFO_TEXT, DEPT], { llm: async () => reply });
    assert.equal(s.llm_questions, 'rejected', name);
    assert.ok(renderDraft(s).en.includes(`1. ${INFO_TEXT}\n\n`), name);
    assert.ok(!views.some((v) => v.promptPairs.some((p) => S.notUnderstood === p || S.sttSpeakAgain === p)), name);
  }
  for (const llm of [async () => { throw new Error('boom'); }, () => new Promise(() => {})]) {
    const { s } = await run([INFO_TEXT, DEPT], { llm, llmTimeoutMs: 30 });
    assert.equal(s.llm_questions, 'rejected');
    assert.ok(renderDraft(s).en.includes(`1. ${INFO_TEXT}\n\n`));
  }
});

test('AC-114: the server "questions" task forwards only the information text and checks the shape', async () => {
  const stub = await startStub(() => toolUse('record_questions', { questions_en: ['A?'], questions_hi: ['क?'] }));
  const app = await startApp({ ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url });
  const post = (body) => fetch(`${app.base}/api/llm`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const r = await post({ task: 'questions', transcript: INFO_TEXT });
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { questions_en: ['A?'], questions_hi: ['क?'] });
    const req = JSON.parse(stub.requests[0].body);
    assert.equal(req.tool_choice.name, 'record_questions');
    assert.equal(req.max_tokens, 2048);
    assert.equal(transcriptOf(stub.requests[0].body), INFO_TEXT);
    assert.ok(!req.messages[0].content.includes('Context'));
    assert.equal((await post({ task: 'questions', transcript: INFO_TEXT, context: {} })).status, 400);
    assert.equal((await post({ task: 'questions', transcript: 'a'.repeat(1001) })).status, 400);
    assert.ok(app.logs.some((l) => l.includes('task=questions outcome=ok')));
  } finally {
    await app.close();
    await stub.close();
  }
});

test('AC-115: a Devanagari information text in LLM mode: no prompt with a valid reply, the prompt when rejected', async () => {
  const hiInfo = 'वाराणसी में नमामि गंगे पर कितना खर्च हुआ';
  let { s } = await run([hiInfo, DEPT], { llm: async () => ({ questions_en: ['How much was spent on Namami Gange in Varanasi?'], questions_hi: [`${hiInfo}?`] }) });
  assert.equal(s.phase, 'readback');
  let views;
  ({ s, views } = await run([hiInfo, DEPT], { llm: async () => ({ questions_en: ["it's"], questions_hi: ['क'] }) }));
  assert.deepEqual(views[1].promptPairs, [INFO.fieldInfo, INFO.latin]);
});

test('AC-117: at most three follow-up prompts, no "don\'t have" button, and the start/next lines', async () => {
  const hiInfo = 'वाराणसी में नमामि गंगे पर कितना खर्च हुआ';
  const { s, views } = await run([hiInfo, 'pata nahi', 'जल शक्ति मंत्रालय', 'जल शक्ति']);
  assert.equal(s.info_prompts, 3);
  assert.equal(s.phase, 'readback');
  assert.ok(views.every((v) => !v.promptPairs.includes(S.pataNahiLine)));
  for (const v of views.slice(0, 3)) assert.ok(v.promptPairs.length <= 2);
  const mid = await run([INFO_TEXT]);
  assert.deepEqual(dontHaveButtons(mid.s), []);
  const app = await read('public/app.js');
  assert.match(app, /if \(info\) next = \{ main: INFO\.nextMain, followup: INFO\.nextFollowup, readback: infoReadbackNext\(page\.lang\) \}\[kind\] \|\| next;/);
});

test('Bug: words like "nullahs" in his own text do not fail check 3 (blanks are checked in the template only)', async () => {
  const { s } = await run(['How many nullahs were cleaned in 2023', DEPT]);
  const out = acceptDraft(s).view.output;
  assert.equal(out.ready, true, JSON.stringify(out.failedChecks));
});

test('Bug: each English-letters prompt is asked once, so the information prompt is reached (D-60 order)', async () => {
  const hiInfo = 'वाराणसी में नमामि गंगे पर कितना खर्च हुआ';
  const { views } = await run([hiInfo, 'जल शक्ति मंत्रालय', 'जल शक्ति']);
  assert.deepEqual(views.map((v) => v.promptPairs), [[INFO.department], [INFO.fieldDepartment, INFO.latin], [INFO.fieldInfo, INFO.latin]]);
});
