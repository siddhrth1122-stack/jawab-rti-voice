// D-1 template rendering, D-6 ready-to-file check, D-17/D-24/D-28 read-back sentences, output data.

import { rowById } from './authorities.js';
import {
  S, QUESTIONS, MONTHS_HI, MONTHS_EN, CHECK_NAMES, DATE_FACT, DETAILS_BLOCK, notGivenLine, filingSteps,
} from './strings.js';

export const MAX_CHARS = 3000; // D-6 check 4 (unverified limit, one constant)

export function remainingQuestions(session) {
  return [1, 2, 3, 4].filter((n) => !session.removed_questions.includes(n));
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

export function renderDraft(session, details = null) {
  const row = rowById(session.case_id);
  if (!row) return null;
  const qs = remainingQuestions(session);
  const d = formatDate(session.date);
  const n = session.number;

  const enIntro = `I applied for ${row.service_en}${d ? ` ${d.prepEn} ${d.en}` : ''}`
    + `${n ? ` (application/claim number: ${n})` : ''}. It has not been decided yet. Please provide the following information:`;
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
    ...qs.map((q, i) => `${i + 1}. ${QUESTIONS.en[q]}`),
    '',
    'If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.',
  ].join('\n');

  const hiIntro = `मैंने${d ? ` ${d.hi} ${d.postHi}` : ''} ${row.service_hi} के लिए आवेदन किया था`
    + `${n ? ` (आवेदन/दावा संख्या: ${n})` : ''}। इस पर अब तक निर्णय नहीं हुआ है। कृपया निम्नलिखित सूचना प्रदान करें:`;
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
    ...qs.map((q, i) => `${i + 1}. ${QUESTIONS.hi[q]}`),
    '',
    'यदि यह सूचना किसी अन्य लोक प्राधिकरण के पास है, तो कृपया इस आवेदन को अधिनियम की धारा 6(3) के अंतर्गत उसे अंतरित करें।',
  ].join('\n');

  const bHi = detailsBlock(details, 'hi');
  const bEn = detailsBlock(details, 'en');
  return { hi: bHi ? `${hi}\n\n${bHi}` : hi, en: bEn ? `${en}\n\n${bEn}` : en };
}

const hasBlank = (t) => /[{}]|undefined|null/.test(t);

// D-6: { ready, failed: [check numbers] }
export function readyCheck(session, details = null) {
  const failed = [];
  const draft = renderDraft(session, details);
  const base = renderDraft(session); // K1: blanks are checked in the template text only, before the D-38 block
  if (!rowById(session.case_id)) failed.push(1);
  if (!session.accepted) failed.push(2);
  if (!base || hasBlank(base.hi) || hasBlank(base.en)) failed.push(3);
  if (!draft || [...draft.hi].length > MAX_CHARS || [...draft.en].length > MAX_CHARS) failed.push(4);
  if (remainingQuestions(session).length < 1) failed.push(5);
  return { ready: failed.length === 0, failed };
}

// D-28 on-screen read-back pairs and the D-17 spoken script.
export function readbackScript(session) {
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
  const qs = remainingQuestions(session);
  const spoken = [
    ...facts.map((p) => p.hi),
    S.questionsHeader.hi,
    ...qs.map((q, i) => `सवाल ${i + 1}: ${QUESTIONS.hi[q]}`),
    S.readbackClose.hi,
  ];
  return { pairs: [...facts, S.readbackClose], spoken };
}

// Everything the output screen shows (spec §3.1 step 5).
export function buildOutput(session, details = null) {
  const row = rowById(session.case_id);
  const draft = renderDraft(session, details);
  const check = readyCheck(session, details);
  const notGiven = [];
  if (!session.number) notGiven.push({ hi: row.number_label_hi, en: row.number_label_en });
  if (!session.date) notGiven.push(DATE_FACT);
  const d = formatDate(session.date);
  const notGivenRow = (label) => ({ label, lines: [S.notGivenShort.hi, S.notGivenShort.en], notGiven: true });
  const summary = [ // D-37, the same values as in the texts
    { label: S.summaryCase, lines: [row.label_hi, row.label_en], notGiven: false },
    { label: S.summaryGoesTo, lines: [row.public_authority, row.ministry_department], notGiven: false },
    session.number
      ? { label: { hi: row.number_label_hi, en: row.number_label_en }, lines: [session.number], notGiven: false }
      : notGivenRow({ hi: row.number_label_hi, en: row.number_label_en }),
    d ? { label: S.summaryDate, lines: [d.hi, d.en], notGiven: false } : notGivenRow(S.summaryDate),
    { label: S.summaryFee, lines: [S.summaryFeeValue.hi, S.summaryFeeValue.en], notGiven: false },
  ];
  return {
    caseId: row.id,
    hi: draft.hi,
    en: draft.en,
    ready: check.ready,
    failedChecks: check.failed.map((n) => CHECK_NAMES[n]),
    notGiven: notGiven.length ? notGivenLine(notGiven) : null,
    ministry_department: row.ministry_department,
    public_authority: row.public_authority,
    steps: filingSteps(row),
    summary,
  };
}
