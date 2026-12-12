// Session state machine (architecture §4.3). Runs in the browser; tested in Node.
// handleTranscript(session, transcript, options) -> { session, view }. The input session is not changed.

import { AUTHORITIES, CASE_IDS, PENSION_CANDIDATES, rowById } from './authorities.js';
import {
  S, GENERIC_NUMBER_LABEL, followupPrompt, twoCasePrompt, noMatchMessage, dontHaveNumber, INFO, infoTooLong, IDENTIFIERS,
} from './strings.js';
import {
  wordCount, hasOtherScript, isOtherLanguageTag, isAccept, ruleExtract, ruleCorrection, toLatinDigits,
  groundNumber, groundDate, yearAnswer, isDontKnow, hasStateKeyword, earlyStop, normalizeNumbers, pfFacts, ruleCorrections, progressFacts, storyIdentifiers,
  digitsSaid, valueSaid, countSaid,
} from './extract.js';
import {
  renderDraft, readbackScript, remainingQuestions, buildOutput, formatDate,
  INFO_MAX, DEPARTMENT_MAX, cleanValue, needsLatin, gateQuestions, infoQuestions, rtiOnlineBadChars,
} from './template.js';
import { todayKolkata } from './storage.js';

export const LLM_TIMEOUT_MS = 15000; // AC-40, D-7j
export const MAX_ROUNDS = 3;
// D-69: a department naming one of these is central, even if it has a state keyword ("Central Electricity Authority").
const CENTRAL_MARKERS = ['central', 'union', 'ministry', 'government of india', 'rajya sabha', 'lok sabha', 'kendriya', 'केंद्र', 'भारत सरकार', 'मंत्रालय'];

export function newSession() {
  return {
    phase: 'story',
    rounds_used: 0,
    pending_special: null,
    candidate_case_ids: [],
    last_asked: [],
    case_id: null,
    number: null,
    date: null,
    not_given: [],
    removed_questions: [],
    accepted: false,
    not_understood_streak: 0,
    latest_transcript: '',
    no_draft_reason: null,
    show_edit_note: false,
    rti_entry_id: null, // D-39: the My RTIs entry for this draft (architecture §17.5)
    has_number: null, // D-44 answer, 'yes' or 'no'; never saved
    story_transcript: '', // D-47 panel row 2
    answers: [], // D-47 panel row 6: each follow-up answer, or the D-45 button label
    last_prompt: [], // the pairs of the round last asked, shown again after a nudge (design A-6)
    path: 'stuck', // D-60: 'stuck' or 'info'; never saved
    info_text: null, // D-60: { first, en }
    department: null, // D-60: { first, en }
    questions: null, // D-61: { en: [], hi: [] } from the LLM, or null for verbatim mode
    llm_questions: 'none', // 'none' | 'pending' | 'ok' | 'rejected'
    info_prompts: 0, // D-60: follow-up prompts used, at most 3
    info_asking: null, // 'department' | 'department_en' | 'info_en' | 'suggestion' | 'options'
    department_suggestion: null, // D-71: the LLM's office, while the confirm prompt is shown
    department_options: null, // §3.11.6 [cut 3]: 2 to 4 LLM offices, while the options prompt is shown
    office_change_first: null, // §3.11.6 [cut 2]: a Devanagari new office, while its English letters are asked
    info_latin_asked: [], // D-60: each English-letters prompt is asked once
    // §3.11.2 (12 Dec): pf facts, kept from the story and every answer
    uan: null,
    amount: null, // digits only
    status: null, // 'rejected' | 'pending' | null
    rejection_count: null,
    rejection_date: null,
    office: null, // the EPFO office, as said
    form: null, // 'Form 19' | 'Form 10C' | 'Form 31'
    // §3.11.5 (12 Dec)
    identifiers: {}, // key (strings.js IDENTIFIERS) -> value as said, for cases other than pf
    progress: [], // progress-fact ids (strings.js PROGRESS)
    id_asking: null, // the identifier asked now
    id_asked: [], // identifiers already asked (each once)
    uan_retry: false, // the UAN prompt was shown again once
  };
}

// D-44: "No" marks the number not given from the start (as D-7l); "Yes" undoes that.
export function setHasNumber(session, answer) {
  const s = structuredClone(session);
  s.has_number = answer;
  s.not_given = s.not_given.filter((f) => f !== 'number');
  if (answer === 'no') s.not_given.push('number');
  return s;
}

function missingFacts(s) {
  const m = [];
  if (!s.case_id) m.push('case');
  if (!s.number && !s.not_given.includes('number')) m.push('number');
  if (!s.date && !s.not_given.includes('date')) m.push('date');
  if (yearMissing(s)) m.push('year'); // D-56
  if (s.case_id === 'pf' && s.path === 'stuck' && !s.status && !s.not_given.includes('status')) m.push('status'); // §3.11.2
  return m;
}

// D-56: a month was given without a year, and the year is not yet marked not remembered.
function yearMissing(s) {
  return Boolean(s.date && s.date.month && s.date.year === null && !s.not_given.includes('year'));
}

const noYear = (facts) => facts.filter((f) => f !== 'year' && f !== 'status'); // the LLM knows only case, number, date (§3.11.2: status is asked by the app)

// §3.11.2: the pf facts in one transcript go into the session. A fact already given is kept, except that
// rejected wins over pending.
function mergePfFacts(s, f) {
  for (const k of ['uan', 'amount', 'office', 'form', 'rejection_date']) if (f[k] && !s[k]) s[k] = f[k];
  if (f.status && (!s.status || f.status === 'rejected')) {
    if (s.status !== f.status) s.rejection_count = null;
    s.status = f.status;
    s.not_given = s.not_given.filter((x) => x !== 'status');
  }
  if (s.status === 'rejected' && f.rejection_count && !s.rejection_count) s.rejection_count = f.rejection_count;
}

// §3.11.5: progress facts and story identifiers from every transcript; one passport verification fact only.
function mergeProgress(s, t) {
  for (const id of progressFacts(t)) {
    const passport = id.startsWith('passport_');
    if (!s.progress.includes(id) && !(passport && s.progress.some((x) => x.startsWith('passport_')))) s.progress.push(id);
  }
  s.progress.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  s.identifiers = { ...storyIdentifiers(t), ...s.identifiers };
}
const ORDER = ['passport_done', 'passport_not_done', 'itr_everified', 'aadhaar_biometric', 'documents'];

// §3.11.2: the claim number is never a value taken as the UAN or the amount.
const sameDigits = (a, b) => Boolean(a && b) && String(a).replace(/\D/g, '') === String(b).replace(/\D/g, '');
const notUanOrAmount = (s, n) => (n && !sameDigits(n, s.uan) && !sameDigits(n, s.amount) ? n : null);

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    Promise.resolve(promise).then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

async function callLlm(llm, task, transcript, context, ms) {
  if (!llm) return null;
  try {
    return await withTimeout(llm(task, transcript, context), ms);
  } catch {
    return null; // D-7j: rule-based for this step
  }
}

// D-36 tracker step from the phase. Steps 4 and 6 are set by the UI (hold press in read-back, .ics press).
const PHASE_STEP = { story: 1, followup: 2, no_draft: 2, readback: 3, output: 5 };

export function trackerStep(phase) {
  return PHASE_STEP[phase];
}

// Marks for the six tracker segments (AC-51): done shows a tick, current and upcoming show the number.
// At step 6 all six are done.
export function trackerSegments(step) {
  return [1, 2, 3, 4, 5, 6].map((n) => {
    if (n < step || step === 6) return { n, state: 'done', mark: 'tick' };
    return { n, state: n === step ? 'current' : 'upcoming', mark: String(n) };
  });
}

// ---- views ----

function mainView(s, promptPairs, speak, details = null) {
  const inReadback = s.phase === 'readback';
  const draft = inReadback ? renderDraft(s, details) : null;
  return {
    screen: 'main',
    promptPairs,
    speak,
    draftHi: draft ? draft.hi : null,
    draftEn: draft ? draft.en : null, // shown instead of draftHi with English chosen (D-50)
    editNote: inReadback && s.show_edit_note,
    repeatPairs: [], // design A-6: the interrupted question, on screen only
  };
}

export function startView(path = 'stuck') {
  return { screen: 'main', promptPairs: [path === 'info' ? INFO.opening : S.opening], speak: [], draftHi: null, draftEn: null, editNote: false, repeatPairs: [] };
}

// A non-round message; in a follow-up round the question is shown again under it (A-6), not spoken.
function nudgeView(s, pair, details, lang) {
  const view = mainView(s, [pair], [pair[lang]], details);
  if (s.phase === 'followup') view.repeatPairs = s.last_prompt;
  return view;
}

function nudge(s, pair, details = null, lang = 'hi') {
  return { session: s, view: nudgeView(s, pair, details, lang) };
}

export function sttFailedView(session, details = null, lang = 'hi') {
  return nudgeView(session, S.sttSpeakAgain, details, lang);
}

function noDraft(s, reason, lang = 'hi') {
  s.phase = 'no_draft';
  s.no_draft_reason = reason;
  s.case_id = null;
  const message = reason === 'state' ? S.stateMatter : reason === 'no_department' ? INFO.noDepartment : noMatchMessage(AUTHORITIES);
  return {
    session: s,
    view: {
      screen: 'no_draft',
      reason,
      message,
      note: reason === 'state' ? S.statePortal : null, // D-58: shown, not spoken
      list: reason === 'unmatched' ? AUTHORITIES : null,
      speak: [message[lang]],
    },
  };
}

function toReadback(s, details = null, lang = 'hi') {
  s.phase = 'readback';
  s.last_asked = [];
  s.last_prompt = [];
  const script = readbackScript(s, lang);
  return { session: s, view: mainView(s, script.pairs, script.spoken, details) };
}

// ---- LLM reply normalisation (the server has validated the shape) ----

function normaliseExtract(x) {
  if (!x || typeof x !== 'object') return null;
  const facts = (a, allowed) => (Array.isArray(a) ? a.filter((f) => allowed.includes(f)) : []);
  return {
    case_ids: Array.isArray(x.case_ids) ? x.case_ids : [],
    pension_unspecified: x.pension_unspecified === true,
    state_matter: x.state_matter === true,
    number: typeof x.number === 'string' ? x.number : null,
    date: x.date || null,
    dont_know: facts(x.dont_know, ['number', 'date']),
    still_missing: Array.isArray(x.still_missing) ? facts(x.still_missing, ['case', 'number', 'date']) : null,
    prompt_hi: typeof x.prompt_hi === 'string' ? x.prompt_hi.trim() : '',
    prompt_en: typeof x.prompt_en === 'string' ? x.prompt_en.trim() : '',
    // §3.11.8 optional fields (the server has made a bad value null)
    uan: typeof x.uan === 'string' ? x.uan : null,
    amount: typeof x.amount === 'string' ? x.amount : null,
    status: ['rejected', 'pending'].includes(x.status) ? x.status : null,
    rejection_count: Number.isInteger(x.rejection_count) ? x.rejection_count : null,
    rejection_date: x.rejection_date || null,
    form: ['Form 19', 'Form 10C', 'Form 31'].includes(x.form) ? x.form : null,
    office: typeof x.office === 'string' ? x.office : null,
    identifiers: x.identifiers && typeof x.identifiers === 'object' ? x.identifiers : {},
    progress_fact_ids: Array.isArray(x.progress_fact_ids) ? x.progress_fact_ids : [],
  };
}

// Every transcript of this run so far (story, answers), with number forms converted (§3.11.8).
const runText = (s) => normalizeNumbers([s.story_transcript, ...s.answers].join('\n'));

// §3.11.8: an LLM value that passes the checks fills only a field the rules left empty (assumption 18).
function mergeLlmFacts(s, x) {
  const said = runText(s);
  const twelve = (v) => /^\d{12}$/.test(toLatinDigits(String(v || '')).replace(/\s/g, ''));
  if (x.uan && !s.uan && twelve(x.uan) && digitsSaid(x.uan, said) && !sameDigits(x.uan, s.number)) s.uan = toLatinDigits(x.uan).replace(/\s/g, '');
  if (x.amount && !s.amount && /^\d+$/.test(toLatinDigits(x.amount).replace(/[\s,]/g, '')) && digitsSaid(x.amount, said)) s.amount = toLatinDigits(x.amount).replace(/[\s,]/g, '');
  if (s.case_id === 'pf' && x.status && !s.status && !s.not_given.includes('status')) s.status = x.status;
  if (s.status === 'rejected' && x.rejection_count && !s.rejection_count && countSaid(x.rejection_count, said)) s.rejection_count = x.rejection_count;
  if (s.status === 'rejected' && x.rejection_date && !s.rejection_date) s.rejection_date = groundDate(x.rejection_date, said);
  if (x.form && !s.form && valueSaid(x.form.replace('Form ', ''), said)) s.form = x.form;
  if (x.office && !s.office && valueSaid(x.office, said)) s.office = x.office.trim();
  for (const [k, v] of Object.entries(x.identifiers || {})) {
    if (!s.identifiers[k] && typeof v === 'string' && valueSaid(v, said)) s.identifiers = { ...s.identifiers, [k]: v.trim() };
  }
  for (const id of x.progress_fact_ids || []) {
    const passport = id.startsWith('passport_');
    if (ORDER.includes(id) && !s.progress.includes(id) && !(passport && s.progress.some((p) => p.startsWith('passport_')))) s.progress.push(id);
  }
  s.progress.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

function llmPromptFor(ext, missing) {
  if (!ext || !ext.prompt_hi || !ext.prompt_en || !/[ऀ-ॿ]/.test(ext.prompt_hi)) return null;
  const sm = ext.still_missing;
  if (!sm || sm.length !== missing.length || !missing.every((f) => sm.includes(f))) return null;
  return { hi: ext.prompt_hi, en: ext.prompt_en };
}

// ---- story and follow-up phases ----

function setCase(s, id) {
  s.case_id = id;
  s.pending_special = null;
  s.candidate_case_ids = [];
}

async function handleFacts(s, t0, opts) {
  const asked = s.last_asked;
  const t = normalizeNumbers(t0); // §3.11.4 number forms
  mergePfFacts(s, pfFacts(t));
  mergeProgress(s, t);
  const llmExt = normaliseExtract(await callLlm(opts.llm, 'extract', t, {
    case_id: s.case_id,
    candidate_case_ids: s.candidate_case_ids,
    missing: noYear(missingFacts(s)),
    last_asked: noYear(asked),
  }, opts.llmTimeoutMs));
  const ext = llmExt || ruleExtract(t, { asked, pendingSpecial: s.pending_special, candidates: s.candidate_case_ids, exclude: [s.uan, s.amount] });

  if (!s.case_id) {
    let ids = CASE_IDS.filter((id) => ext.case_ids.includes(id)); // table order, valid ids only
    if (s.pending_special === 'two_case') ids = ids.filter((id) => s.candidate_case_ids.includes(id));
    if (s.pending_special) {
      if (ids.length === 1) setCase(s, ids[0]);
    } else if (ids.length >= 2) {
      s.pending_special = 'two_case';
      s.candidate_case_ids = ids.slice(0, 2);
    } else if (ids.length === 1) {
      setCase(s, ids[0]);
    } else if (ext.state_matter) {
      return noDraft(s, 'state', opts.lang);
    } else if (ext.pension_unspecified) {
      s.pending_special = 'pension';
      s.candidate_case_ids = [...PENSION_CANDIDATES];
    }
  }

  if (llmExt) mergeLlmFacts(s, llmExt); // §3.11.8
  if (!s.number && !s.not_given.includes('number')) {
    let n = notUanOrAmount(s, groundNumber(ext.number, t) || groundNumber(ext.number, t0));
    if (!n && llmExt && ext.number) { // §3.11.8: an LLM number that fails a check gives the rule result for it
      n = notUanOrAmount(s, ruleExtract(t, { asked, pendingSpecial: s.pending_special, candidates: s.candidate_case_ids, exclude: [s.uan, s.amount] }).number);
    }
    if (n) s.number = n;
  }
  if (!s.date && !s.not_given.includes('date')) {
    const d = groundDate(ext.date, t);
    if (d) s.date = d;
  }
  // D-7l with the D-25 scope: only facts asked in this round and not supplied.
  for (const f of ['number', 'date']) {
    if (ext.dont_know.includes(f) && asked.includes(f) && !s[f] && !s.not_given.includes(f)) s.not_given.push(f);
  }
  if (asked.includes('status') && !s.status && isDontKnow(t)) s.not_given.push('status'); // §3.11.2: as the Don't know button
  if (asked.includes('year') && yearMissing(s)) { // D-56: only a year from 2000 to this year completes the date
    const y = yearAnswer(t, Number(todayKolkata(opts.now).slice(0, 4)));
    if (y) s.date = { ...s.date, year: y };
    else if (isDontKnow(t)) s.not_given.push('year');
  }
  return nextRound(s, opts, llmExt);
}

// After an answer or a D-45 tap: read-back, no draft, or the next round for the facts still missing.
function nextRound(s, opts, llmExt) {
  let missing = missingFacts(s);
  if (!missing.length) return identifierOrReadback(s, opts);
  if (s.rounds_used >= MAX_ROUNDS) {
    if (missing.includes('case')) return noDraft(s, 'unmatched', opts.lang);
    if (!missing.includes('year')) return identifierOrReadback(s, opts);
    missing = ['year']; // D-56: the year is still asked once the rounds are used
  }

  s.rounds_used += 1;
  s.last_asked = missing;
  s.phase = 'followup';
  const pairs = [];
  const facts = noYear(missing);
  if (facts.includes('case') && s.pending_special) {
    pairs.push(s.pending_special === 'pension'
      ? S.pension
      : twoCasePrompt(rowById(s.candidate_case_ids[0]), rowById(s.candidate_case_ids[1])));
    const rest = facts.filter((f) => f !== 'case');
    if (rest.length) pairs.push(followupPrompt(rest, GENERIC_NUMBER_LABEL));
  } else if (facts.length) {
    const row = rowById(s.case_id);
    const p = llmPromptFor(llmExt, facts)
      || followupPrompt(facts, row ? { hi: row.number_label_hi, en: row.number_label_en } : null);
    pairs.push(missing.includes('status') ? { hi: `${p.hi} ${S.statusLine.hi}`, en: `${p.en} ${S.statusLine.en}` } : p); // design 12.2: appended to the same pair
  } else if (missing.includes('status')) {
    pairs.push(S.statusLine);
  }
  if (missing.includes('year')) pairs.push(S.yearQuestion);
  pairs.push(S.pataNahiLine); // D-31: always added by the app
  s.last_prompt = pairs;
  return { session: s, view: mainView(s, pairs, pairs.map((p) => p[opts.lang])) };
}

// ---- §3.11.5 identifier prompts: number not given, case known, rounds done; outside the three rounds ----

function identifierGiven(s, key) {
  if (key === 'pf_uan') return Boolean(s.uan);
  if (key === 'pf_office') return Boolean(s.office);
  return Boolean(s.identifiers[key]);
}

function nextIdentifier(s) {
  if (s.path !== 'stuck' || !s.case_id || s.number) return null;
  if (s.has_number !== 'no' && !s.not_given.includes('number')) return null;
  return (IDENTIFIERS[s.case_id] || []).find((d) => !s.id_asked.includes(d.key) && !identifierGiven(s, d.key)
    && (!d.afterNoOnly || s.has_number === 'no')) || null;
}

// The next identifier prompt, or the read-back. before: pairs shown above the prompt (the 12.13 UAN message).
function identifierOrReadback(s, opts, before = []) {
  const d = nextIdentifier(s);
  if (!d) {
    s.id_asking = null;
    return toReadback(s, opts.details, opts.lang);
  }
  s.phase = 'followup';
  s.id_asking = d.key;
  s.last_asked = [];
  const pairs = [...before, S.identifierPrompts[d.key], S.pataNahiLine]; // design 12.4, B-2
  s.last_prompt = pairs;
  return { session: s, view: mainView(s, pairs, pairs.map((p) => p[opts.lang])) };
}

function handleIdentifier(s, t0, opts) {
  const key = s.id_asking;
  const v = cleanValue(t0); // D-60
  if ([...v].length > DEPARTMENT_MAX) return infoTooLongView(s, DEPARTMENT_MAX, opts); // D-62, 100 characters, not counted
  const t = normalizeNumbers(t0);
  mergePfFacts(s, pfFacts(t));
  mergeProgress(s, t);
  if (isDontKnow(v)) { // D-7l: not given
    s.id_asked.push(key);
    return identifierOrReadback(s, opts);
  }
  if (key === 'pf_uan') {
    const digits = toLatinDigits(t).replace(/\D/g, '');
    if (digits.length !== 12) { // not kept; asked once more with the 12.13 message
      if (s.uan_retry) {
        s.id_asked.push(key);
        return identifierOrReadback(s, opts);
      }
      s.uan_retry = true;
      return identifierOrReadback(s, opts, [S.uanTwelve]);
    }
    s.uan = digits;
  } else if (key === 'pf_office') {
    s.office = s.office || v;
  } else {
    s.identifiers = { ...s.identifiers, [key]: v };
  }
  if (!s.id_asked.includes(key)) s.id_asked.push(key);
  return identifierOrReadback(s, opts);
}

// ---- D-45 "don't have" buttons (P1: number and date) ----

const resolved = (s, f) => {
  if (f === 'case') return Boolean(s.case_id);
  if (f === 'status') return Boolean(s.status) || s.not_given.includes('status');
  if (f === 'year') return !yearMissing(s);
  return Boolean(s[f]) || s.not_given.includes(f);
};

function numberLabel(s) {
  const row = rowById(s.case_id);
  return row ? { hi: row.number_label_hi, en: row.number_label_en } : GENERIC_NUMBER_LABEL;
}

// One button per number or date fact asked in this round and not yet resolved.
export function dontHaveButtons(session) {
  if (session.phase !== 'followup') return [];
  if (session.id_asking) return [{ fact: 'identifier', pair: S.dontHaveThis }]; // §3.11.5
  const out = [];
  if (session.last_asked.includes('number') && !resolved(session, 'number')) {
    out.push({ fact: 'number', pair: dontHaveNumber(numberLabel(session)) });
  }
  if (session.last_asked.includes('date') && !resolved(session, 'date')) out.push({ fact: 'date', pair: S.dontHaveDate });
  if (session.last_asked.includes('year') && !resolved(session, 'year')) out.push({ fact: 'year', pair: S.dontHaveYear });
  return out;
}

// A tap acts as D-7l for that fact only. view is null while a fact asked in the round is still open.
export function dontHave(session, fact, options = {}) {
  const opts = { details: null, lang: 'hi', ...options };
  const s = structuredClone(session);
  const button = dontHaveButtons(s).find((b) => b.fact === fact);
  if (!button) return { session: s, view: null };
  if (fact === 'identifier') { // §3.11.5: not given, and not asked again
    s.id_asked.push(s.id_asking);
    s.answers.push(`${button.pair.hi} / ${button.pair.en}`);
    return identifierOrReadback(s, opts);
  }
  s.not_given.push(fact);
  s.answers.push(`${button.pair.hi} / ${button.pair.en}`);
  if (!s.last_asked.every((f) => resolved(s, f))) return { session: s, view: null };
  return nextRound(s, opts, null);
}

// ---- §3.11.2: the status buttons of a pf round (D-45 style) ----

export function statusButtons(session) {
  if (session.phase !== 'followup' || !session.last_asked.includes('status') || resolved(session, 'status')) return [];
  return [{ id: 'rejected', pair: S.statusRejected }, { id: 'pending', pair: S.statusPending }, { id: 'dont_know', pair: S.statusDontKnow }];
}

// A tap sets the status ("Don't know" leaves it not given). view is null while a fact asked in the round is still open.
export function pickStatus(session, id, options = {}) {
  const opts = { details: null, lang: 'hi', ...options };
  const s = structuredClone(session);
  const button = statusButtons(s).find((b) => b.id === id);
  if (!button) return { session: s, view: null };
  if (id === 'dont_know') s.not_given.push('status');
  else { s.status = id; s.rejection_count = null; }
  s.answers.push(`${button.pair.hi} / ${button.pair.en}`);
  if (!s.last_asked.every((f) => resolved(s, f))) return { session: s, view: null };
  return nextRound(s, opts, null);
}

// ---- D-45 P2: case buttons and the read-back accept button ----

// One button per case option when the round asks the case: the pension or two-case options, else all eight.
export function caseButtons(session) {
  if (session.phase !== 'followup' || !session.last_asked.includes('case') || session.case_id) return [];
  const ids = session.pending_special === 'pension' ? PENSION_CANDIDATES
    : session.pending_special === 'two_case' ? session.candidate_case_ids : CASE_IDS;
  return ids.map((id) => {
    const row = rowById(id);
    return { id, pair: { hi: row.label_hi, en: row.label_en } };
  });
}

// A tap sets the case exactly as saying that label would. view is null if the case is not offered.
export function pickCase(session, caseId, options = {}) {
  const opts = { details: null, lang: 'hi', ...options };
  const s = structuredClone(session);
  const button = caseButtons(s).find((b) => b.id === caseId);
  if (!button) return { session: s, view: null };
  setCase(s, caseId);
  s.answers.push(`${button.pair.hi} / ${button.pair.en}`);
  return nextRound(s, opts, null);
}

// A tap on "Looks right, continue" acts as a D-2 accept phrase.
export function acceptDraft(session, options = {}) {
  const opts = { details: null, ...options };
  const s = structuredClone(session);
  if (s.phase !== 'readback') return { session: s, view: null };
  return accept(s, opts);
}

function accept(s, opts) {
  s.accepted = true;
  s.phase = 'output';
  return { session: s, view: { screen: 'output', output: buildOutput(s, opts.details) } };
}

// ---- D-47 "Your case so far" ----

export function casePanel(session) {
  const s = session;
  if (s.path === 'info') { // D-63, D-67 Q-8
    return [
      { label: S.summaryCase, value: { pair: INFO.caseLabel, chip: null } },
      { label: INFO.panelOffice, value: s.department ? { text: s.department.first } : { pair: S.stillNeeded, chip: 'needed' } },
      { label: INFO.panelInfo, value: { text: s.info_text ? s.info_text.first : '' } },
      { label: S.panelAnswers, value: { list: [...s.answers] } },
    ];
  }
  const row = rowById(s.case_id);
  const state = (f) => (s.not_given.includes(f)
    ? { pair: S.notGivenShort, chip: 'notgiven' }
    : { pair: S.stillNeeded, chip: 'needed' });
  const d = formatDate(s.date);
  return [
    { label: S.panelHasNumber, value: { pair: s.has_number === 'no' ? S.panelNo : S.panelYes } },
    { label: S.panelStory, value: { text: s.story_transcript } },
    { label: S.summaryCase, value: row ? { pair: { hi: row.label_hi, en: row.label_en }, chip: null } : state('case') },
    { // D-53: after "No", the number row is "Don't have one" in normal text
      label: numberLabel(s),
      value: s.number ? { text: s.number } : (s.has_number === 'no' ? { pair: S.dontHaveOne, chip: null } : state('number')),
    },
    { label: S.summaryDate, value: d ? { pair: { hi: d.hi, en: d.en }, chip: null } : state('date') },
    { label: S.panelAnswers, value: { list: [...s.answers] } },
  ];
}

// ---- read-back phase ----

// ---- Change A: the information path (D-60 to D-63) ----

function infoAsk(s, field, opts) {
  s.info_prompts += 1;
  s.info_asking = field;
  if (field !== 'department') s.info_latin_asked.push(field);
  s.phase = 'followup';
  s.last_asked = [];
  const pairs = field === 'department' ? [INFO.department]
    : [field === 'department_en' ? INFO.fieldDepartment : INFO.fieldInfo, INFO.latin];
  s.last_prompt = pairs;
  return { session: s, view: mainView(s, pairs, [pairs.at(-1)[opts.lang]]) };
}

function infoTooLongView(s, max, opts) { // D-62: does not use up a prompt
  const pair = infoTooLong(max);
  return { session: s, view: mainView(s, [pair], [pair[opts.lang]]) };
}

// D-71: the LLM's suggested office, or null if it fails any check.
function suggestionOf(reply) {
  const v = reply && typeof reply === 'object' && typeof reply.department_suggestion === 'string' ? cleanValue(reply.department_suggestion) : '';
  if (!v || !/[A-Za-z]/.test(v) || [...v].length > DEPARTMENT_MAX || rtiOnlineBadChars(v).length || needsLatin(v)) return null;
  if (v.includes('/') || /\sor\s/i.test(v)) return null; // §3.11.6: one office, never two joined (AC-161)
  if (hasStateKeyword(v) && !CENTRAL_MARKERS.some((m) => v.toLowerCase().includes(m))) return null; // D-63, D-69
  return v;
}

function infoSuggest(s, opts) { // D-71: replaces the department prompt; does not use up a prompt
  s.info_asking = 'suggestion';
  s.phase = 'followup';
  s.last_asked = [];
  const pairs = [INFO.suggest(s.department_suggestion)];
  s.last_prompt = pairs;
  return { session: s, view: mainView(s, pairs, [pairs[0][opts.lang]]) };
}

// §3.11.6 [cut 3]: 2 to 4 options, each valid as a D-71 suggestion, or null (then D-71 as before).
function optionsOf(reply) {
  const list = reply && typeof reply === 'object' && Array.isArray(reply.department_options) ? reply.department_options : [];
  const valid = [...new Set(list.map((o) => suggestionOf({ department_suggestion: o })).filter(Boolean))];
  return valid.length >= 2 ? valid.slice(0, 4) : null;
}

function infoOptions(s, opts) { // §3.11.6: replaces the D-71 prompt; the option names are not spoken
  s.info_asking = 'options';
  s.phase = 'followup';
  s.last_asked = [];
  const pairs = [INFO.whichOffice];
  s.last_prompt = pairs;
  return { session: s, view: mainView(s, pairs, [pairs[0][opts.lang]]) };
}

// §3.11.6: an ordinal or an option's name without "Railway"/"Railways" chooses that option.
const ORDINALS = [['pehla', 'पहला', 'first', '1'], ['doosra', 'दूसरा', 'second', '2'], ['teesra', 'तीसरा', 'third', '3'], ['chautha', 'चौथा', 'fourth', '4']];
function chooseOption(t, list) {
  const bare = (x) => x.toLowerCase().replace(/\brailways?\b/g, ' ').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const w = bare(t);
  const i = ORDINALS.findIndex((o) => o.includes(w));
  if (i >= 0) return list[i] || null;
  return list.find((o) => bare(o) && bare(o) === w) || null;
}

export function suggestionButtons(session) {
  if (session.phase !== 'followup') return [];
  if (session.info_asking === 'options') { // §3.11.6: the name once, one line
    return [...session.department_options.map((name, i) => ({ id: `option${i + 1}`, pair: { hi: name, en: name }, plain: true })), { id: 'no', pair: INFO.suggestNo }];
  }
  if (session.info_asking !== 'suggestion') return [];
  return [{ id: 'yes', pair: INFO.suggestYes }, { id: 'no', pair: INFO.suggestNo }];
}

// D-71: "Yes, this one" sets the department to the suggestion; "No, I'll name it" gives today's department prompt.
export async function pickSuggestion(session, id, options = {}) {
  const opts = { details: null, lang: 'hi', llmTimeoutMs: LLM_TIMEOUT_MS, ...options };
  const s = structuredClone(session);
  const button = suggestionButtons(s).find((b) => b.id === id);
  if (!button) return { session: s, view: null };
  s.answers.push(button.plain ? button.pair.en : `${button.pair.hi} / ${button.pair.en}`);
  const v = s.department_suggestion;
  s.department_suggestion = null;
  s.department_options = null;
  s.info_asking = null;
  if (id === 'yes') s.department = { first: v, en: v };
  if (button.plain) s.department = { first: button.pair.en, en: button.pair.en }; // §3.11.6: the option, exactly
  return infoNext(s, opts);
}

async function infoNext(s, opts) {
  const canAsk = s.info_prompts < MAX_ROUNDS;
  if (!s.department) return canAsk ? infoAsk(s, 'department', opts) : noDraft(s, 'no_department', opts.lang);
  if (needsLatin(s.department.en) && canAsk && !s.info_latin_asked.includes('department_en')) return infoAsk(s, 'department_en', opts);
  if (s.llm_questions === 'pending') { // D-61: the reply, or its failure, is awaited here
    let reply = null;
    try { reply = await opts.questionsReply; } catch { reply = null; }
    s.questions = gateQuestions(reply, s.info_text.first);
    s.llm_questions = s.questions ? 'ok' : 'rejected';
  }
  if (!s.questions && needsLatin(s.info_text.en) && canAsk && !s.info_latin_asked.includes('info_en')) return infoAsk(s, 'info_en', opts);
  s.info_asking = null;
  return toReadback(s, opts.details, opts.lang);
}

async function handleInfo(s, t, opts) {
  const v = cleanValue(t);
  if (s.phase === 'story') {
    if ([...v].length > INFO_MAX) return infoTooLongView(s, INFO_MAX, opts);
    s.info_text = { first: v, en: v };
    let questionsCall = null;
    if (opts.llm) { // D-61: once, with the information text only, as soon as step 1 has it
      s.llm_questions = 'pending';
      questionsCall = callLlm(opts.llm, 'questions', v, undefined, opts.llmTimeoutMs);
      opts = { ...opts, questionsReply: questionsCall };
      const reply = await questionsCall; // callLlm never rejects
      s.department_options = optionsOf(reply); // §3.11.6 [cut 3]
      if (s.department_options) return { ...infoOptions(s, opts), questionsCall };
      s.department_suggestion = suggestionOf(reply); // D-71
      if (s.department_suggestion) return { ...infoSuggest(s, opts), questionsCall };
    }
    const r = await infoNext(s, opts);
    return { ...r, questionsCall };
  }
  let field = s.info_asking;
  if (field === 'change_office' || field === 'change_office_en') return changeOfficeAnswer(s, v, field, opts); // §3.11.6 [cut 2]
  if (field === 'suggestion' || field === 'options') { // D-71: an accept phrase is "Yes, this one"; anything else is his own department answer
    const sug = s.department_suggestion;
    const list = s.department_options;
    s.department_suggestion = null;
    s.department_options = null;
    field = 'department';
    s.info_asking = field;
    const chosen = list ? chooseOption(v, list) : null; // §3.11.6: an ordinal or an option's name
    if (chosen) {
      s.department = { first: chosen, en: chosen };
      return infoNext(s, opts);
    }
    if (!list && isAccept(v) && v.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').trim().split(/\s+/).length <= 3) { // D-73: a yes-word plus an office name is his own answer
      s.department = { first: sug, en: sug };
      return infoNext(s, opts);
    }
    if (['no', 'nahi', 'nahin', 'नहीं', 'नही'].includes(v.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, '').trim())) return infoNext(s, opts); // D-72: "No, I'll name it"
  }
  const max = field === 'info_en' ? INFO_MAX : DEPARTMENT_MAX;
  if ([...v].length > max) return infoTooLongView(s, max, opts);
  if (field === 'department' || field === 'department_en') {
    if (isDontKnow(v)) return infoNext(s, opts); // D-7l: not a department; the prompt is used up
    if ((hasStateKeyword(v) || earlyStop(v, 'info')) && !CENTRAL_MARKERS.some((m) => v.toLowerCase().includes(m))) return noDraft(s, 'state', opts.lang); // D-63: the department only; D-69: central markers; §3.11.3
    s.department = field === 'department' ? { first: v, en: v } : { ...s.department, en: v };
  } else if (field === 'info_en') {
    s.info_text = { ...s.info_text, en: v };
  }
  return infoNext(s, opts);
}

// §3.11.6 [cut 2]: "Change the office" on the information-path read-back. Not counted in the D-60 budget.
const OFFICE_WORDS = ['office', 'daftar', 'दफ़्तर', 'ऑफिस', 'vibhag', 'विभाग', 'department'];
const CHANGE_WORDS = ['badlo', 'बदलो', 'बदलिए', 'बदलना', 'change'];
const NAME_FILLERS = ['to', 'the', 'it', 'is', 'as', 'hai', 'है', 'ko', 'को', 'karo', 'karna', 'करो', 'करना'];
const noNukta = (x) => x.toLowerCase().replace(/\u093C/g, '');

// null when the reply has no office word and change word; else { name } with the office named after them, or null.
export function officeChange(t) {
  const text = String(t || '');
  const tokens = [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
  const isIn = (list, w) => list.some((x) => noNukta(x) === noNukta(w));
  let office = false;
  let change = false;
  const at = tokens.find((m) => { // the name starts after the word that completes the pair
    office ||= isIn(OFFICE_WORDS, m[0]);
    change ||= isIn(CHANGE_WORDS, m[0]);
    return office && change;
  });
  if (!at) return null;
  let rest = text.slice(at.index + at[0].length).replace(/^[\s,.:;\-–—।]+/u, '');
  for (let m; (m = rest.match(/^([\p{L}\p{M}]+)[\s,.:;]*/u)) && NAME_FILLERS.includes(m[1].toLowerCase());) rest = rest.slice(m[0].length);
  const name = cleanValue(rest.replace(/[\s.।!?]+$/u, ''));
  return { name: /[\p{L}]/u.test(name) ? name : null };
}

export function changeOffice(session, options = {}) {
  const opts = { details: null, lang: 'hi', ...options };
  const s = structuredClone(session);
  if (s.path !== 'info' || s.phase !== 'readback') return { session: s, view: null };
  s.info_asking = 'change_office';
  s.phase = 'followup';
  s.last_asked = [];
  s.last_prompt = [INFO.department];
  return { session: s, view: mainView(s, [INFO.department], [INFO.department[opts.lang]]) };
}

function changeOfficeAnswer(s, v, field, opts) {
  const back = () => { // D-7l or empty: the read-back, department unchanged, no message
    s.info_asking = null;
    s.office_change_first = null;
    return toReadback(s, opts.details, opts.lang);
  };
  if (!v || isDontKnow(v)) return back();
  if ([...v].length > DEPARTMENT_MAX) return infoTooLongView(s, DEPARTMENT_MAX, opts); // D-62
  if (field === 'change_office' && (hasStateKeyword(v) || earlyStop(v, 'info')) && !CENTRAL_MARKERS.some((m) => v.toLowerCase().includes(m))) return noDraft(s, 'state', opts.lang); // D-63, §3.11.3
  if (field === 'change_office' && needsLatin(v)) { // D-62: the English letters are asked once
    s.office_change_first = v;
    s.info_asking = 'change_office_en';
    const pairs = [INFO.fieldDepartment, INFO.latin];
    s.last_prompt = pairs;
    return { session: s, view: mainView(s, pairs, [pairs.at(-1)[opts.lang]]) };
  }
  s.department = field === 'change_office' ? { first: v, en: v } : { first: s.office_change_first, en: v };
  return back();
}

async function handleInfoReadback(s, t, opts) {
  if (isAccept(t)) return accept(s, opts);
  const oc = officeChange(t); // §3.11.6 [cut 2]
  if (oc) {
    const r = changeOffice(s, opts);
    return oc.name ? handleInfo(r.session, oc.name, opts) : r;
  }
  const r = ruleCorrection(t); // D-61: the LLM is not used for corrections on this path
  const count = infoQuestions(s).en.length;
  if (r.op === 'remove_question' && Number.isInteger(r.question) && r.question >= 1 && r.question <= count) {
    if (count === 1) return nudge(s, S.refuseLastQuestion, opts.details, opts.lang); // D-67 Q-9
    const drop = (list) => list.filter((_, i) => i !== r.question - 1);
    s.questions = { en: drop(s.questions.en), hi: drop(s.questions.hi) };
    return toReadback(s, opts.details, opts.lang);
  }
  return nudge(s, INFO.startAgain, opts.details, opts.lang);
}

const PF_OPS = ['uan_swap', 'set_status', 'set_office', 'set_amount', 'set_uan'];

// §3.11.8: an LLM operation whose value fails a check becomes 'none' (so the reply gets the rule result, D-7h).
function checkLlmOp(o, s, n) {
  const said = `${runText(s)}\n${n}`;
  const none = { op: 'none' };
  if (o.op === 'set_uan') return o.uan && /^\d{12}$/.test(toLatinDigits(o.uan).replace(/\s/g, '')) && digitsSaid(o.uan, n) ? { ...o, uan: toLatinDigits(o.uan).replace(/\s/g, '') } : none;
  if (o.op === 'set_amount') return o.amount && /^\d+$/.test(toLatinDigits(o.amount).replace(/[\s,]/g, '')) && digitsSaid(o.amount, n) ? { ...o, amount: toLatinDigits(o.amount).replace(/[\s,]/g, '') } : none;
  if (o.op === 'set_office') return o.office && valueSaid(o.office, n) ? { ...o, office: o.office.trim() } : none;
  if (o.op === 'set_status') {
    if (!['rejected', 'pending'].includes(o.status)) return none;
    return { ...o, count: o.count && countSaid(o.count, said) ? o.count : null, date: null };
  }
  return o;
}

// One correction operation on the working copy w. Returns 'ok', 'refused' (last question) or 'none'.
function applyOp(w, r, t, n, qs) {
  if (r.op === 'set_number') {
    const v = groundNumber(r.number, t) || groundNumber(r.number, n);
    if (!v) return 'none';
    w.number = v;
    w.not_given = w.not_given.filter((f) => f !== 'number');
  } else if (r.op === 'set_date') {
    const d = groundDate(r.date, n);
    if (!d) return 'none';
    w.date = d;
    w.not_given = w.not_given.filter((f) => f !== 'date' && f !== 'year');
  } else if (r.op === 'set_case') {
    if (!CASE_IDS.includes(r.case_id)) return 'none';
    w.case_id = r.case_id;
  } else if (r.op === 'remove_question' && Number.isInteger(r.question) && r.question >= 1) {
    if (qs.length === 1) return 'refused';
    if (r.question > qs.length) return 'none';
    w.removed_questions.push(qs[r.question - 1]);
  } else if (r.op === 'uan_swap') { // §3.11.4: only a claim number of exactly 12 digits
    const digits = w.number ? toLatinDigits(w.number) : '';
    if (!/^\d{12}$/.test(digits)) return 'none';
    w.uan = digits;
    w.number = null;
  } else if (r.op === 'remove_number') {
    w.number = null;
    if (w.has_number !== 'no' && !w.not_given.includes('number')) w.not_given.push('number');
  } else if (r.op === 'set_status') {
    w.status = r.status;
    w.rejection_count = r.status === 'rejected' ? r.count || null : null;
    w.rejection_date = r.status === 'rejected' ? r.date || null : null;
    w.not_given = w.not_given.filter((f) => f !== 'status');
  } else if (r.op === 'set_office') {
    w.office = r.office;
  } else if (r.op === 'set_amount') {
    w.amount = r.amount;
  } else if (r.op === 'set_uan') {
    w.uan = r.uan;
  } else return 'none';
  return 'ok';
}

async function handleReadback(s, t, opts) {
  if (s.path === 'info') return handleInfoReadback(s, t, opts);
  if (isAccept(t)) return accept(s, opts);
  const qs = remainingQuestions(s);
  const n = normalizeNumbers(t); // §3.11.4 number forms
  const pfOnly = (ops) => ops.filter((o) => s.case_id === 'pf' || !PF_OPS.includes(o.op));
  let ops = pfOnly(ruleCorrections(n, s.case_id)); // assumption 18: a reply the rules recognise is applied by the rules
  if (!ops.length) {
    const llmReply = await callLlm(opts.llm, 'correct', t, { case_id: s.case_id, question_count: qs.length }, opts.llmTimeoutMs);
    if (llmReply && typeof llmReply === 'object') {
      ops = pfOnly(Array.isArray(llmReply.ops) && llmReply.ops.length ? llmReply.ops.map((o) => checkLlmOp(o, s, n)) : [llmReply]); // §3.11.4
    }
  }

  // Every operation, in the order said; if one cannot be applied, nothing changes (D-7h).
  const w = structuredClone(s);
  let result = ops.length ? 'ok' : 'none';
  for (const r of ops) {
    result = applyOp(w, r, t, n, qs);
    if (result !== 'ok') break;
  }
  if (result === 'ok') {
    Object.assign(s, w);
    s.not_understood_streak = 0;
    return toReadback(s, opts.details, opts.lang);
  }
  if (result === 'refused') {
    s.not_understood_streak = 0;
    return nudge(s, S.refuseLastQuestion, opts.details, opts.lang);
  }
  s.not_understood_streak += 1;
  if (s.not_understood_streak >= 2) s.show_edit_note = true;
  return nudge(s, S.notUnderstood, opts.details, opts.lang);
}

export async function handleTranscript(session, transcript, options = {}) {
  const opts = {
    llm: null, detectedLanguage: null, llmTimeoutMs: LLM_TIMEOUT_MS, details: null, lang: 'hi', now: new Date(), ...options,
  };
  const s = structuredClone(session);
  const t = String(transcript || '').trim();
  s.latest_transcript = t;
  const words = wordCount(t);
  if (words === 0 || (words < 2 && s.phase === 'story')) return nudge(s, S.notHeard, opts.details, opts.lang); // D-7b, Q5
  if (hasOtherScript(t) || isOtherLanguageTag(opts.detectedLanguage)) return nudge(s, S.otherLanguage, opts.details, opts.lang); // D-7f
  if (s.phase === 'story') s.story_transcript = t; // D-47 panel
  if (s.phase === 'story' && earlyStop(t, s.path)) return noDraft(s, 'state', opts.lang); // §3.11.3: before any /api/llm call
  else if (s.phase === 'followup' || s.phase === 'readback') s.answers.push(t);
  if (s.phase === 'readback') return handleReadback(s, t, opts);
  if (s.path === 'info' && (s.phase === 'story' || s.phase === 'followup')) return handleInfo(s, t, opts);
  if (s.phase === 'followup' && s.id_asking) return handleIdentifier(s, t, opts); // §3.11.5
  if (s.phase === 'story' || s.phase === 'followup') return handleFacts(s, t, opts);
  return { session: s, view: null };
}
