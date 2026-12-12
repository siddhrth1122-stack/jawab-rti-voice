// Rule-based extraction (no-key mode) and shared text checks.
// D-2 accept/corrections, D-5 keywords, D-7b/e/f/l, D-30, D-32, assumptions.md Q3 and Q5 to Q9.

import {
  AUTHORITIES, STATE_KEYWORDS, STATE_KEYWORDS_CASE_SENSITIVE, PENSION_KEYWORDS, PENSION_OPTION_WORDS,
  BODY_NAMES, INFO_STOP_EXCEPTIONS,
} from './authorities.js';

const DEV_DIGITS = '०१२३४५६७८९';

export function toLatinDigits(s) {
  return s.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)));
}

// Word normalisation for matching: NFC, lower case, no nukta, chandrabindu as anusvara, no dots.
export function normWord(s) {
  return s.normalize('NFC').toLowerCase()
    .replace(/़/g, '')
    .replace(/ँ/g, 'ं')
    .replace(/\./g, '');
}

const TOKEN_RE = /[\p{L}\p{M}\p{N}]+(?:[\/\-.][\p{L}\p{M}\p{N}]+)*/gu;
const SENTENCE_BREAK_RE = /[।॥|?!.\n]/;

// Tokens with their raw text, normalised form and sentence number (D-32 sentence rule).
export function tokenize(text) {
  const clean = String(text || '').replace(/['’`]/g, '');
  const tokens = [];
  let sentence = 0;
  let last = 0;
  for (const m of clean.matchAll(TOKEN_RE)) {
    if (SENTENCE_BREAK_RE.test(clean.slice(last, m.index))) sentence += 1;
    tokens.push({ raw: m[0], norm: normWord(m[0]), sentence });
    last = m.index + m[0].length;
  }
  return tokens;
}

function phraseWords(phrase) {
  return tokenize(phrase).map((t) => t.norm);
}

function phraseAt(words, pw, i) {
  for (let k = 0; k < pw.length; k += 1) if (words[i + k] !== pw[k]) return false;
  return true;
}

export function containsPhrase(words, phrase) {
  const pw = phraseWords(phrase);
  if (!pw.length) return false;
  for (let i = 0; i + pw.length <= words.length; i += 1) if (phraseAt(words, pw, i)) return true;
  return false;
}

function containsAny(words, phrases) {
  return phrases.some((p) => containsPhrase(words, p));
}

function wordsOf(text) {
  return tokenize(text).map((t) => t.norm);
}

export function wordCount(text) {
  return tokenize(text).length;
}

// D-7f: a letter outside Devanagari (U+0900-U+097F) and Latin.
export function hasOtherScript(text) {
  for (const ch of String(text || '')) {
    if (!/\p{L}/u.test(ch)) continue;
    const cp = ch.codePointAt(0);
    if (cp >= 0x0900 && cp <= 0x097f) continue;
    if (/\p{Script=Latin}/u.test(ch)) continue;
    return true;
  }
  return false;
}

export function isOtherLanguageTag(tag) {
  if (typeof tag !== 'string' || !tag.trim()) return false;
  const primary = tag.trim().toLowerCase().split('-')[0];
  return primary !== 'hi' && primary !== 'en';
}

// ---- cases ----

export function matchRows(text) {
  const words = wordsOf(text);
  return AUTHORITIES.filter((r) => containsAny(words, r.keywords)).map((r) => r.id);
}

export function hasStateKeyword(text) {
  const words = wordsOf(text);
  if (containsAny(words, STATE_KEYWORDS)) return true;
  const raw = tokenize(text).map((t) => t.raw);
  return STATE_KEYWORDS_CASE_SENSITIVE.some((k) => raw.includes(k));
}

// §3.11.3: the story names a state or city body. On the stuck path a D-5 keyword prevents the stop;
// on the information path an exception phrase does.
export function earlyStop(text, path) {
  const words = wordsOf(text);
  if (!containsAny(words, BODY_NAMES)) return false;
  if (path === 'info') return !containsAny(words, INFO_STOP_EXCEPTIONS);
  return matchRows(text).length === 0;
}

export function hasPensionKeyword(text) {
  return containsAny(wordsOf(text), PENSION_KEYWORDS);
}

export function pensionOptions(text) {
  const words = wordsOf(text);
  return Object.keys(PENSION_OPTION_WORDS).filter((id) => containsAny(words, PENSION_OPTION_WORDS[id]));
}

// ---- accept and "don't know" ----

const ACCEPT = ['theek hai', 'thik hai', 'ठीक है', 'haan', 'हाँ', 'हां', 'sahi hai', 'सही है',
  'bilkul', 'बिल्कुल', 'ok', 'okay', 'ओके', 'yes'];
// K2: a phrase at position 0 followed by one of these is not an accept.
const NEGATIONS = ['नहीं', 'nahi', 'nahin', 'not', 'no', 'मत', 'mat'].map((w) => phraseWords(w)[0]);

export function isAccept(text) {
  const words = wordsOf(text);
  return ACCEPT.some((p) => {
    const pw = phraseWords(p);
    return pw.length <= words.length && phraseAt(words, pw, 0) && !NEGATIONS.includes(words[pw.length]);
  });
}

const DONT_KNOW = ['pata nahi', 'yaad nahi', 'पता नहीं', 'याद नहीं', 'dont know', 'dont remember',
  'मालूम नहीं', 'nahi pata', 'नहीं पता'];

export function isDontKnow(text) {
  return containsAny(wordsOf(text), DONT_KNOW);
}

// ---- dates (D-30, D-32) ----

const MONTH_VARIANTS = [
  ['january', 'janvari', 'janwari', 'जनवरी'],
  ['february', 'farvari', 'farwari', 'फ़रवरी', 'फरवरी'],
  ['march', 'मार्च'],
  ['april', 'aprail', 'अप्रैल', 'अप्रेल'],
  ['may', 'mai', 'मई'],
  ['june', 'joon', 'जून'],
  ['july', 'julai', 'जुलाई'],
  ['august', 'agast', 'अगस्त'],
  ['september', 'sept', 'sitambar', 'सितंबर', 'सितम्बर'],
  ['october', 'aktubar', 'अक्टूबर', 'अक्तूबर'],
  ['november', 'navambar', 'नवंबर', 'नवम्बर'],
  ['december', 'disambar', 'दिसंबर', 'दिसम्बर'],
].map((list) => list.map(normWord));
const AMBIGUOUS_MONTH = new Set(['may', 'mai', normWord('मई')]);

export function monthOf(norm) {
  const i = MONTH_VARIANTS.findIndex((list) => list.includes(norm));
  return i === -1 ? null : i + 1;
}

const AFTER_MARKERS = new Set(['se', 'से', 'since', 'tak', 'तक', 'from'].map(normWord));
const BEFORE_MARKERS = new Set(['since', 'from', 'till', 'until']);
const APPLIED_CUES = ['aavedan', 'आवेदन', 'application', 'apply', 'applied', 'kiya tha', 'किया था',
  'diya tha', 'दिया था', 'jama', 'जमा', 'bhara tha', 'भरा था', 'lagaya tha', 'लगाया था', 'submit',
  'file kiya', 'फ़ाइल किया', 'एप्लीकेशन', 'अप्लाई', 'सबमिट'];

const inRange = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

export function cleanDate(d) {
  if (!d || typeof d !== 'object') return null;
  const day = inRange(d.day, 1, 31) ? d.day : null;
  const month = inRange(d.month, 1, 12) ? d.month : null;
  const year = inRange(d.year, 1900, 2099) ? d.year : null;
  if (month === null && year === null) return null; // D-30: a bare day is ignored
  return { day: month === null ? null : day, month, year };
}

// Every date mention with a month or a year, in order, with the token span it covers.
function findDates(tokens) {
  const out = [];
  const used = new Set();
  for (let i = 0; i < tokens.length; i += 1) {
    if (used.has(i)) continue;
    const raw = toLatinDigits(tokens[i].raw);
    let m = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (m) {
      const d = cleanDate({ day: +m[1], month: +m[2], year: +m[3] });
      if (d && d.month) { out.push({ date: d, start: i, end: i }); used.add(i); }
      continue;
    }
    m = raw.match(/^(\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      const d = cleanDate({ day: null, month: +m[1], year: +m[2] });
      if (d && d.month) { out.push({ date: d, start: i, end: i }); used.add(i); }
      continue;
    }
    const month = monthOf(tokens[i].norm);
    if (month) {
      let start = i;
      let end = i;
      let day = null;
      let year = null;
      const prev = tokens[i - 1];
      if (prev && !used.has(i - 1) && prev.sentence === tokens[i].sentence) {
        const pm = toLatinDigits(prev.norm).match(/^(\d{1,2})(st|nd|rd|th)?$/);
        if (pm && inRange(+pm[1], 1, 31)) { day = +pm[1]; start = i - 1; }
      }
      const next = tokens[i + 1];
      if (next && next.sentence === tokens[i].sentence) {
        const nm = toLatinDigits(next.raw).match(/^(\d{4})$/);
        if (nm && inRange(+nm[1], 1900, 2099)) { year = +nm[1]; end = i + 1; }
      }
      if (AMBIGUOUS_MONTH.has(tokens[i].norm) && day === null && year === null) continue;
      for (let k = start; k <= end; k += 1) used.add(k);
      out.push({ date: cleanDate({ day, month, year }), start, end });
      continue;
    }
    const ym = raw.match(/^(\d{4})$/);
    if (ym && inRange(+ym[1], 1900, 2099)) {
      used.add(i);
      out.push({ date: { day: null, month: null, year: +ym[1] }, start: i, end: i });
    }
  }
  return { dates: out, used };
}

function sentenceWords(tokens, s) {
  return tokens.filter((t) => t.sentence === s).map((t) => t.norm);
}

const sameDate = (a, b) => a.day === b.day && a.month === b.month && a.year === b.year;

export function extractDate(text, asked) {
  const tokens = tokenize(text);
  const { dates } = findDates(tokens);
  if (asked) return dates.length ? dates[0].date : null;
  const qualified = [];
  for (const c of dates) {
    const after = tokens[c.end + 1];
    const before = tokens[c.start - 1];
    if (after && AFTER_MARKERS.has(after.norm)) continue;
    if (before && BEFORE_MARKERS.has(before.norm)) continue;
    if (!containsAny(sentenceWords(tokens, tokens[c.start].sentence), APPLIED_CUES)) continue;
    if (!qualified.some((q) => sameDate(q, c.date))) qualified.push(c.date);
  }
  return qualified.length === 1 ? qualified[0] : null;
}

// D-56: a year answer, a 4-digit year from 2000 to the current year; null otherwise.
export function yearAnswer(text, currentYear) {
  for (const t of tokenize(text)) {
    const m = toLatinDigits(t.raw).match(/^(\d{4})$/);
    if (m && inRange(+m[1], 2000, currentYear)) return +m[1];
  }
  return null;
}

// ---- numbers (assumptions.md Q3) ----

const NUMBER_TOKEN_RE = /^[A-Za-z0-9०-९]+(?:[\/\-][A-Za-z0-9०-९]+)*$/;
const NUMBER_CUES = new Set(['number', 'नंबर', 'संख्या', 'id', 'आईडी', 'claim', 'क्लेम', 'file', 'फ़ाइल',
  'ppo', 'pran', 'urn', 'eid', 'acknowledgement', 'पावती', 'receipt', 'रसीद', 'account', 'खाता'].map(normWord));

function numberCandidates(tokens) {
  const { used } = findDates(tokens);
  const out = [];
  tokens.forEach((t, i) => {
    if (used.has(i) || !NUMBER_TOKEN_RE.test(t.raw)) return;
    const digits = (toLatinDigits(t.raw).match(/\d/g) || []).length;
    if (digits >= 5) out.push({ value: t.raw, sentence: t.sentence });
  });
  return out;
}

export function extractNumber(text, asked) {
  const tokens = tokenize(text);
  const cands = numberCandidates(tokens);
  if (asked) return cands.length ? cands[0].value : null;
  const qualified = [];
  for (const c of cands) {
    if (!sentenceWords(tokens, c.sentence).some((w) => NUMBER_CUES.has(w))) continue;
    if (!qualified.includes(c.value)) qualified.push(c.value);
  }
  return qualified.length === 1 ? qualified[0] : null;
}

// ---- grounding (architecture §7.1) ----

function groundText(s) {
  return toLatinDigits(String(s || '').normalize('NFC').toLowerCase());
}

export function groundNumber(number, transcript) {
  if (typeof number !== 'string' || !number.trim() || number.length > 64) return null;
  const strip = (s) => groundText(s).replace(/[\s\-\/]/g, '');
  const n = strip(number);
  return n && strip(transcript).includes(n) ? number.trim() : null;
}

export function groundDate(date, transcript) {
  const d = cleanDate(date);
  if (!d) return null;
  const t = groundText(transcript);
  const words = wordsOf(transcript);
  const out = { ...d };
  if (out.day !== null && !t.includes(String(out.day))) out.day = null;
  if (out.year !== null && !t.includes(String(out.year))) out.year = null;
  if (out.month !== null) {
    const named = MONTH_VARIANTS[out.month - 1].some((v) => words.includes(v));
    if (!named && !t.includes(String(out.month))) out.month = null;
  }
  return cleanDate(out);
}

// ---- corrections (D-2) ----

const QUESTION_WORDS = new Set(['sawal', 'सवाल', 'question'].map(normWord));
const REMOVE_WORDS = new Set(['hatao', 'हटाओ', 'remove'].map(normWord));
const QUESTION_NUMBERS = new Map([
  ['ek', 1], ['do', 2], ['teen', 3], ['chaar', 4], ['1', 1], ['2', 2], ['3', 3], ['4', 4],
  ['एक', 1], ['दो', 2], ['तीन', 3], ['चार', 4], ['पहला', 1], ['दूसरा', 2], ['तीसरा', 3], ['चौथा', 4],
].map(([k, v]) => [normWord(k), v]));
const NUMBER_KEYWORDS = new Set(['number', 'नंबर', 'संख्या'].map(normWord));
const DATE_KEYWORDS = new Set(['date', 'tareekh', 'तारीख'].map(normWord));

function questionNumber(w) {
  return w === undefined ? null : QUESTION_NUMBERS.get(toLatinDigits(w)) || null;
}

export function ruleCorrection(text) {
  const tokens = tokenize(text);
  const words = tokens.map((t) => t.norm);
  const none = { op: 'none', number: null, date: null, case_id: null, question: null };

  const qi = words.findIndex((w) => QUESTION_WORDS.has(w));
  const removing = words.some((w) => REMOVE_WORDS.has(w)) || containsPhrase(words, 'हटा दो');
  if (qi !== -1 && removing) {
    const n = questionNumber(words[qi + 1]) || questionNumber(words[qi - 1]);
    if (n) return { ...none, op: 'remove_question', question: n };
  }
  if (words.some((w) => NUMBER_KEYWORDS.has(w))) {
    const cands = numberCandidates(tokens);
    if (cands.length) return { ...none, op: 'set_number', number: cands[0].value };
  }
  if (words.some((w) => DATE_KEYWORDS.has(w) || monthOf(w))) {
    const { dates } = findDates(tokens);
    if (dates.length) return { ...none, op: 'set_date', date: dates[0].date };
  }
  const rows = matchRows(text);
  if (rows.length === 1) return { ...none, op: 'set_case', case_id: rows[0] };
  return none;
}

// Rule-based fact extraction for the story and follow-up phases.
// Returns the same shape as the LLM extract reply (architecture §9.5), minus the prompt fields.
export function ruleExtract(text, { asked = [], pendingSpecial = null, candidates = [] } = {}) {
  let caseIds = matchRows(text);
  if (pendingSpecial === 'pension') {
    const opts = pensionOptions(text);
    if (opts.length === 1) caseIds = opts;
  }
  if (pendingSpecial === 'two_case') caseIds = caseIds.filter((id) => candidates.includes(id));
  return {
    case_ids: caseIds,
    pension_unspecified: hasPensionKeyword(text),
    state_matter: hasStateKeyword(text),
    number: extractNumber(text, asked.includes('number')),
    date: extractDate(text, asked.includes('date')),
    dont_know: isDontKnow(text) ? ['number', 'date'] : [],
  };
}

// ---- D-38 details cleaning: only removes words, never adds any ----
// Each returns { value, reason }: value is the cleaned string, or null with reason 'short' (D-7b) or 'mobile'.

const TRAIL_PUNCT_RE = /[\s।.]+$/u;

function stripPhrases(text, leading) {
  let t = String(text || '').trim();
  for (const p of leading) {
    const m = new RegExp(`^${p}(?=\\s|$)`, 'iu').exec(t);
    if (m) { t = t.slice(m[0].length); break; }
  }
  t = t.replace(TRAIL_PUNCT_RE, '');
  t = t.replace(/(^|\s)(hai|है)$/iu, '');
  return t.replace(TRAIL_PUNCT_RE, '').trim();
}

export function cleanName(text) {
  const v = stripPhrases(text, ['mera naam', 'मेरा नाम', 'my name is']);
  return wordCount(v) >= 1 ? { value: v, reason: null } : { value: null, reason: 'short' };
}

export function cleanAddress(text) {
  const v = stripPhrases(text, ['mera pata', 'मेरा पता', 'my address is']);
  return wordCount(v) >= 2 ? { value: v, reason: null } : { value: null, reason: 'short' };
}

export function cleanMobile(text) {
  const m = /^(\+?)([0-9]+)$/.exec(toLatinDigits(String(text || '')).replace(/[\s.\-]/g, ''));
  const bad = { value: null, reason: 'mobile' };
  if (!m) return bad;
  const [, plus, d] = m;
  if (d.length === 12 && d.startsWith('91')) return { value: d.slice(2), reason: null };
  if (plus) return bad;
  if (d.length === 10) return { value: d, reason: null };
  if (d.length === 11 && d.startsWith('0')) return { value: d.slice(1), reason: null };
  return bad;
}

// ---- D-51 speech output ----

// One utterance per sentence, split after । . ? !
export function splitSentences(text) {
  return String(text || '').split(/(?<=[।.?!])\s+/u).map((x) => x.trim()).filter(Boolean);
}

// The longest an utterance may stay "Speaking" without its onend: characters x 90 ms + 3 s, max 25 s.
export function speechWatchdogMs(text) {
  return Math.min([...String(text || '')].length * 90 + 3000, 25000);
}
