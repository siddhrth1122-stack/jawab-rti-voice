// D-1 template rendering, D-6 ready-to-file check, D-17/D-24/D-28 read-back sentences, output data.

import { rowById } from './authorities.js';
import {
  S, QUESTIONS, QUESTIONS_R, IDENTIFIERS, PROGRESS, MONTHS_HI, MONTHS_EN, CHECK_NAMES, DATE_FACT, YEAR_FACT, DETAILS_BLOCK, notGivenLine, filingSteps,
  leftOutMessage, changeCharsLine, INFO, infoReadbackFact, infoDepartmentNote, infoFilingSteps, GRIEVANCE_PORTAL,
} from './strings.js';
import { toLatinDigits } from './extract.js';

export const MAX_CHARS = 3000; // D-6 check 4 (unverified limit, one constant)

export function remainingQuestions(session) {
  return [1, 2, 3, 4].filter((n) => !session.removed_questions.includes(n));
}

// §3.11.2: R1-R4 for a rejected pf claim, else the D-1 four.
export function questionSet(session) {
  return session.case_id === 'pf' && session.status === 'rejected' ? QUESTIONS_R : QUESTIONS;
}

// §3.11.2 status sentences; null when the status is not given.
export function pfStatus(session) {
  if (session.status === 'pending') return { en: 'It has not been decided yet.', hi: 'इस पर अब तक निर्णय नहीं हुआ है।' };
  if (session.status !== 'rejected') return null;
  const n = session.rejection_count;
  const rd = formatDate(session.rejection_date);
  return {
    en: `It was rejected${n === 1 ? ' once' : n ? ` ${n} times` : ''}${rd ? `, most recently on ${rd.en}` : ''}.`,
    hi: `यह दावा${n === 1 ? ' एक बार' : n ? ` ${n} बार` : ''} खारिज किया गया${rd ? `, आख़िरी बार ${rd.hi} को` : ''}।`,
  };
}

// §3.11 (12 Dec): a Devanagari value is left out of the English text (D-48 rule); null then.
export const englishValue = (v) => (v && !needsLatin(v) ? toLatinDigits(v) : null);

// §3.11.2: the pf first paragraph. claimLabel: 'application/claim number' (RTI) or 'claim ID' (grievance text).
export function pfIntroEn(session, claimLabel = 'application/claim number') {
  const d = formatDate(session.date);
  const n = session.number ? toLatinDigits(session.number) : null;
  const office = englishValue(session.office);
  const st = pfStatus(session);
  return `I applied for a PF claim${session.form ? ` (${session.form})` : ''}${d ? ` ${d.prepEn} ${d.en}` : ''}`
    + `${n ? ` (${claimLabel}: ${n})` : ''}${session.amount ? ` for Rs ${session.amount}` : ''}`
    + `${office ? ` (EPFO office: ${office})` : ''}.${session.uan ? ` My UAN is ${session.uan}.` : ''}${st ? ` ${st.en}` : ''}`;
}

// §3.11.7: the grievance text (English only), from the same facts and rules as the RTI text.
export function grievanceText(session) {
  return `${pfIntroEn(session, 'claim ID')} Please settle my claim. If it cannot be settled, please tell me in writing the exact reason and what I need to do to correct it.`;
}

// §3.11.5: the identifiers sentence of a case other than pf. A Devanagari value is kept in Hindi and left out
// of English (leftOut lists its label); asSaid keeps it in English too (the read-back).
export function identifierSentence(session, asSaid = false) {
  if (session.case_id === 'pf') return { hi: null, en: null, leftOut: [] };
  const given = (IDENTIFIERS[session.case_id] || []).filter((d) => (session.identifiers || {})[d.key]);
  const value = (d) => session.identifiers[d.key];
  const en = given.filter((d) => asSaid || englishValue(value(d))).map((d) => `${d.label.en}: ${asSaid ? value(d) : englishValue(value(d))}`);
  return {
    hi: given.length ? `मेरे आवेदन की पहचान के लिए विवरण: ${given.map((d) => `${d.label.hi}: ${value(d)}`).join(', ')}।` : null,
    en: en.length ? `Details to identify my application: ${en.join(', ')}.` : null,
    leftOut: asSaid ? [] : given.filter((d) => !englishValue(value(d))).map((d) => d.label),
  };
}

// §3.11.5: the progress-fact sentence pairs for this case, in the fixed order. For pf, status is the progress fact.
export function progressPairs(session) {
  return (session.progress || []).filter((id) => PROGRESS[id] && PROGRESS[id].cases.includes(session.case_id))
    .map((id) => ({ hi: PROGRESS[id].hi, en: PROGRESS[id].en }));
}

function pfIntroHi(session) {
  const d = formatDate(session.date);
  const st = pfStatus(session);
  return `मैंने${d ? ` ${d.hi} ${d.postHi}` : ''} पीएफ दावे${session.form ? ` (${session.form})` : ''} के लिए आवेदन किया था`
    + `${session.number ? ` (आवेदन/दावा संख्या: ${session.number})` : ''}${session.amount ? `, राशि ₹${session.amount}` : ''}`
    + `${session.office ? ` (EPFO दफ़्तर: ${session.office})` : ''}।${session.uan ? ` मेरा UAN ${session.uan} है।` : ''}${st ? ` ${st.hi}` : ''}`;
}

// Date written at the precision given (D-1). Returns null when no date.
export function formatDate(date) {
  if (!date) return null;
  const hi = [date.day, date.month ? MONTHS_HI[date.month - 1] : null, date.year].filter((x) => x !== null).join(' ');
  const en = [date.day, date.month ? MONTHS_EN[date.month - 1] : null, date.year].filter((x) => x !== null).join(' ');
  const full = date.day !== null;
  return { hi, en, postHi: full ? 'को' : 'में', prepEn: full ? 'on' : 'in' };
}

// D-38 applicant block lines for one language; null when no details are given.
function detailsBlock(details, lang) {
  if (!details || (details.name == null && details.address == null && details.phone == null)) return null;
  const w = DETAILS_BLOCK[lang];
  return [w.close, w.applicant, ...['name', 'address', 'phone']
    .filter((f) => details[f] != null).map((f) => `${w[f]} ${details[f]}`)].join('\n');
}

// D-48: the characters RTI Online accepts, plus space and line break (spaces and line breaks assumed).
const RTI_ONLINE_CHAR = /[A-Za-z0-9,.\-_()/@:&?\\% \n]/;

// Each character outside the RTI Online set, once, in order of first appearance.
export function rtiOnlineBadChars(text) {
  return [...new Set([...String(text || '')].filter((c) => !RTI_ONLINE_CHAR.test(c)))];
}

// D-48: the details as they go into the English block. Digits become 0-9 first; a name or address
// still outside the set is left out (never transliterated). leftOut lists those fields.
function englishDetails(details) {
  if (!details) return { details: null, leftOut: [] };
  const out = { ...details };
  const leftOut = [];
  for (const f of ['name', 'address', 'phone']) {
    if (out[f] == null) continue;
    out[f] = toLatinDigits(out[f]);
    if (f !== 'phone' && rtiOnlineBadChars(out[f]).length) { out[f] = null; leftOut.push(f); }
  }
  return { details: out, leftOut };
}

// ---- Change A: the information path (D-61 to D-63) ----

export const INFO_MAX = 1000; // D-62
export const DEPARTMENT_MAX = 100;

// D-60: trimmed, every run of spaces and line breaks made one space.
export const cleanValue = (t) => String(t || '').replace(/\s+/g, ' ').trim();

// D-62: a Devanagari letter (U+0900 to U+097F, except the digits ०–९).
export const needsLatin = (t) => /[\u0900-\u0965\u0970-\u097F]/.test(String(t || ''));

const digitRuns = (t) => toLatinDigits(String(t)).match(/[0-9]+/g) || [];

// D-61 gate on an LLM "questions" reply: { en, hi } lists, or null for verbatim mode.
export function gateQuestions(reply, infoText) {
  if (!reply || typeof reply !== 'object') return null;
  const { questions_en: en, questions_hi: hi } = reply;
  if (!Array.isArray(en) || !Array.isArray(hi) || en.length !== hi.length || en.length < 1 || en.length > 5) return null;
  const known = new Set(digitRuns(infoText));
  const ok = (x) => typeof x === 'string' && x.trim() && [...x].length <= 300 && !/[\r\n]/.test(x)
    && digitRuns(x).every((r) => known.has(r));
  if (!en.every((x) => ok(x) && rtiOnlineBadChars(x).length === 0)) return null;
  if (!hi.every((x) => ok(x) && !/[{}]/.test(x))) return null;
  return { en: en.map((x) => x.trim()), hi: hi.map((x) => x.trim()) };
}

// The question items of each text: the LLM's, or his information text verbatim (D-61).
export function infoQuestions(session) {
  if (session.questions) return session.questions;
  return { en: [toLatinDigits(session.info_text.en)], hi: [session.info_text.first] };
}

function renderInfoDraft(session, details) {
  if (!session.department || !session.info_text) return null;
  const q = infoQuestions(session);
  const en = [
    'To,',
    'The Central Public Information Officer,',
    session.department.en,
    '',
    'Subject: Request for information under Section 6(1) of the Right to Information Act, 2005',
    '',
    'Sir/Madam,',
    'Please provide the following information:',
    '',
    ...q.en.map((x, i) => `${i + 1}. ${x}`),
    '',
    'If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.',
  ].join('\n');
  const hi = [
    'सेवा में,',
    'केंद्रीय जन सूचना अधिकारी,',
    session.department.first,
    '',
    'विषय: सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना हेतु आवेदन',
    '',
    'महोदय/महोदया,',
    'कृपया निम्नलिखित सूचना प्रदान करें:',
    '',
    ...q.hi.map((x, i) => `${i + 1}. ${x}`),
    '',
    'यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।',
  ].join('\n');
  const bHi = detailsBlock(details, 'hi');
  const bEn = detailsBlock(englishDetails(details).details, 'en');
  return { hi: bHi ? `${hi}\n\n${bHi}` : hi, en: bEn ? `${en}\n\n${bEn}` : en };
}

export function renderDraft(session, details = null) {
  if (session.path === 'info') return renderInfoDraft(session, details);
  const row = rowById(session.case_id);
  if (!row) return null;
  const qs = remainingQuestions(session);
  const d = formatDate(session.date);
  const n = session.number;
  const nEn = n ? toLatinDigits(n) : n; // D-48: digits 0-9 in the English text only
  const pf = row.id === 'pf';
  const Q = questionSet(session);

  const ids = identifierSentence(session);
  const extraEn = [ids.en, ...progressPairs(session).map((p) => p.en)].filter(Boolean).map((x) => ` ${x}`).join('');
  const extraHi = [ids.hi, ...progressPairs(session).map((p) => p.hi)].filter(Boolean).map((x) => ` ${x}`).join('');
  const enIntro = pf ? `${pfIntroEn(session)} Please provide the following information:` : `I applied for ${row.service_en}${d ? ` ${d.prepEn} ${d.en}` : ''}`
    + `${nEn ? ` (application/claim number: ${nEn})` : ''}.${extraEn} It has not been decided yet. Please provide the following information:`;
  const en = [
    'To,',
    'The Central Public Information Officer,',
    `${row.public_authority}, ${row.ministry_department}`,
    '',
    'Subject: Request for information under Section 6(1) of the Right to Information Act, 2005',
    '',
    'Sir/Madam,',
    enIntro,
    '',
    ...qs.map((q, i) => `${i + 1}. ${Q.en[q]}`),
    '',
    'If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.',
  ].join('\n');

  const hiIntro = pf ? `${pfIntroHi(session)} कृपया निम्नलिखित सूचना प्रदान करें:` : `मैंने${d ? ` ${d.hi} ${d.postHi}` : ''} ${row.service_hi} के लिए आवेदन किया था`
    + `${n ? ` (आवेदन/दावा संख्या: ${n})` : ''}।${extraHi} इस पर अब तक निर्णय नहीं हुआ है। कृपया निम्नलिखित सूचना प्रदान करें:`;
  const hi = [
    'सेवा में,',
    'केंद्रीय जन सूचना अधिकारी,',
    `${row.public_authority}, ${row.ministry_department}`,
    '',
    'विषय: सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना हेतु आवेदन',
    '',
    'महोदय/महोदया,',
    hiIntro,
    '',
    ...qs.map((q, i) => `${i + 1}. ${Q.hi[q]}`),
    '',
    'यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।',
  ].join('\n');

  const bHi = detailsBlock(details, 'hi');
  const bEn = detailsBlock(englishDetails(details).details, 'en');
  return { hi: bHi ? `${hi}\n\n${bHi}` : hi, en: bEn ? `${en}\n\n${bEn}` : en };
}

const hasBlank = (t) => /[{}]|undefined|null/.test(t);

// The information path with his values replaced, so check 3 looks at the template text only (K1).
function templateOnly(s) {
  const v = (x) => (x ? { first: 'x', en: 'x' } : x);
  const q = s.questions ? { en: s.questions.en.map(() => 'x'), hi: s.questions.hi.map(() => 'x') } : null;
  return { ...s, department: v(s.department), info_text: v(s.info_text), questions: q };
}

// D-6: { ready, failed: [check numbers] }
export function readyCheck(session, details = null) {
  const failed = [];
  const draft = renderDraft(session, details);
  const info = session.path === 'info';
  const base = renderDraft(info ? templateOnly(session) : session); // K1: blanks are checked in the template text only, before the D-38 block
  if (info ? !(session.department && session.department.en) : !rowById(session.case_id)) failed.push(1); // D-61: a department
  if (!session.accepted) failed.push(2);
  if (!base || hasBlank(base.hi) || hasBlank(base.en)) failed.push(3);
  if (!draft || [...draft.hi].length > MAX_CHARS || [...draft.en].length > MAX_CHARS) failed.push(4);
  if ((info ? (session.info_text ? infoQuestions(session).en.length : 0) : remainingQuestions(session).length) < 1) failed.push(5);
  const badChars = draft ? rtiOnlineBadChars(draft.en) : []; // D-48 check 6: the English text only
  if (badChars.length) failed.push(6);
  return { ready: failed.length === 0, failed, badChars };
}

// D-28 on-screen read-back pairs and the D-17 spoken script. With lang 'en' the English halves are
// spoken, with the D-50 lead-in "Question {n}:". The details are never passed in (AC-68).
export function readbackScript(session, lang = 'hi') {
  if (session.path === 'info') { // D-63
    const fact = infoReadbackFact(session.department.first, session.department.en);
    const close = lang === 'en' ? S.readbackCloseEn : S.readbackClose;
    const lead = lang === 'en' ? 'Question' : 'सवाल';
    return {
      pairs: [fact, close],
      spoken: [fact[lang], S.questionsHeader[lang], ...infoQuestions(session)[lang].map((x, i) => `${lead} ${i + 1}: ${x}`), close[lang]],
    };
  }
  const row = rowById(session.case_id);
  const d = formatDate(session.date);
  const facts = [{
    hi: `मैंने यह समझा: आपका मामला ${row.label_hi} का है। यह RTI ${row.public_authority} को जाएगा।`,
    en: `I understood: your case is ${row.label_en}. This RTI will go to ${row.public_authority}.`,
  }];
  if (session.number) {
    facts.push({
      hi: `आपका ${row.number_label_hi} ${session.number} है।`,
      en: `Your ${row.number_label_en} is ${session.number}.`,
    });
  }
  if (d) facts.push({ hi: `आपने ${d.hi} ${d.postHi} आवेदन किया था।`, en: `You applied ${d.prepEn} ${d.en}.` });
  if (row.id === 'pf') { // §3.11.2, design 12.3
    if (session.office) facts.push({ hi: `EPFO दफ़्तर: ${session.office}`, en: `EPFO office: ${session.office}` });
    if (session.amount) facts.push({ hi: `राशि: ₹${session.amount}`, en: `Amount: Rs ${session.amount}` });
    if (session.uan) facts.push({ hi: `मेरा UAN ${session.uan} है।`, en: `My UAN is ${session.uan}.` });
    const st = pfStatus(session);
    if (st) facts.push(st);
  } else { // §3.11.5, design 12.3: the identifiers sentence, then each progress fact
    const hiIds = identifierSentence(session).hi;
    if (hiIds) facts.push({ hi: hiIds, en: identifierSentence(session, true).en });
    facts.push(...progressPairs(session));
  }
  const qs = remainingQuestions(session);
  const lead = lang === 'en' ? 'Question' : 'सवाल';
  const close = lang === 'en' ? S.readbackCloseEn : S.readbackClose; // D-54
  const spoken = [
    ...facts.map((p) => p[lang]),
    S.questionsHeader[lang],
    ...qs.map((q, i) => `${lead} ${i + 1}: ${questionSet(session)[lang][q]}`),
    close[lang],
  ];
  return { pairs: [...facts, close], spoken };
}

// Everything the output screen shows (spec §3.1 step 5).
function buildInfoOutput(session, details) {
  const draft = renderDraft(session, details);
  const check = readyCheck(session, details);
  const dep = session.department;
  return {
    caseId: 'info',
    hi: draft.hi,
    en: draft.en,
    ready: check.ready,
    failedChecks: check.failed.map((n) => (n === 6
      ? { hi: CHECK_NAMES[6].hi, en: `${CHECK_NAMES[6].en} ${check.badChars.join(' ')}` }
      : CHECK_NAMES[n])),
    charsLine: check.badChars.length ? changeCharsLine(check.badChars) : null,
    leftOut: englishDetails(details).leftOut.map(leftOutMessage),
    notGiven: null,
    ministry_department: '',
    public_authority: dep.en, // D-68 Q-S4: the English-letters value
    steps: infoFilingSteps(dep.en),
    summary: [
      { label: S.summaryCase, lines: [INFO.caseLabel.hi, INFO.caseLabel.en], notGiven: false },
      { label: INFO.summaryDepartment, lines: dep.first === dep.en ? [dep.en] : [dep.first, dep.en], notGiven: false },
      { label: S.summaryFee, lines: [S.summaryFeeValue.hi, S.summaryFeeValue.en], notGiven: false },
    ],
    info: { note: infoDepartmentNote(dep.first, dep.en), central: INFO.central },
  };
}

export function buildOutput(session, details = null) {
  if (session.path === 'info') return buildInfoOutput(session, details);
  const row = rowById(session.case_id);
  const draft = renderDraft(session, details);
  const check = readyCheck(session, details);
  const notGiven = [];
  const noNumber = !session.number && session.has_number === 'no'; // D-53: never "Not given" after "No"
  if (!session.number && !noNumber) notGiven.push({ hi: row.number_label_hi, en: row.number_label_en });
  if (!session.date) notGiven.push(DATE_FACT);
  else if (session.date.month && session.date.year === null) notGiven.push(YEAR_FACT); // D-56
  const d = formatDate(session.date);
  const notGivenRow = (label) => ({ label, lines: [S.notGivenShort.hi, S.notGivenShort.en], notGiven: true });
  const summary = [ // D-37, the same values as in the texts
    { label: S.summaryCase, lines: [row.label_hi, row.label_en], notGiven: false },
    { label: S.summaryGoesTo, lines: [row.public_authority, row.ministry_department], notGiven: false },
    session.number
      ? { label: { hi: row.number_label_hi, en: row.number_label_en }, lines: [session.number], notGiven: false }
      : noNumber
        ? { label: { hi: row.number_label_hi, en: row.number_label_en }, lines: [S.dontHaveOne.hi, S.dontHaveOne.en], notGiven: false }
        : notGivenRow({ hi: row.number_label_hi, en: row.number_label_en }),
    d ? { label: S.summaryDate, lines: [d.hi, d.en], notGiven: false } : notGivenRow(S.summaryDate),
    { label: S.summaryFee, lines: [S.summaryFeeValue.hi, S.summaryFeeValue.en], notGiven: false },
  ];
  return {
    caseId: row.id,
    hi: draft.hi,
    en: draft.en,
    ready: check.ready,
    failedChecks: check.failed.map((n) => (n === 6
      ? { hi: CHECK_NAMES[6].hi, en: `${CHECK_NAMES[6].en} ${check.badChars.join(' ')}` }
      : CHECK_NAMES[n])),
    charsLine: check.badChars.length ? changeCharsLine(check.badChars) : null, // D-48
    leftOut: [...englishDetails(details).leftOut, ...(row.id === 'pf' && session.office && needsLatin(session.office) ? [S.officeLabel] : []),
      ...identifierSentence(session).leftOut].map(leftOutMessage), // D-48, §3.11
    notGiven: notGiven.length ? notGivenLine(notGiven) : null,
    ministry_department: row.ministry_department,
    public_authority: row.public_authority,
    steps: filingSteps(row),
    summary,
    ...pfHelp(session, row),
  };
}

// §3.11.7: the order block and, [cut 5], the grievance block; pf only. Without the grievance block, line 1 is the fallback.
function pfHelp(session, row) {
  if (row.id !== 'pf') return { order: null, grievance: null };
  const grievance = { text: grievanceText(session), portal: GRIEVANCE_PORTAL };
  return { order: { title: S.orderTitle, lines: [grievance ? S.orderLine1 : S.orderLine1NoComplaint, S.orderLine2] }, grievance };
}
