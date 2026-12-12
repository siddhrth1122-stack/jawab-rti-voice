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
// Main-session ruling R-1 (13 Dec): "from" after a date is not a D-32 marker when it names a place ("from the Pune office").
const FROM_PLACE_WORDS = new Set(['the', 'a', 'my', 'our']);
const APPLIED_CUES = ['aavedan', 'आवेदन', 'application', 'apply', 'applied', 'kiya tha', 'किया था',
  'diya tha', 'दिया था', 'jama', 'जमा', 'bhara tha', 'भरा था', 'lagaya tha', 'लगाया था', 'submit',
  'file kiya', 'फ़ाइल किया', 'एप्लीकेशन', 'अप्लाई', 'सबमिट',
  'dala tha', 'daala tha', 'डाला था']; // §3.11.2 row P2-2 (12 Dec)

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
    if (after && AFTER_MARKERS.has(after.norm)
      && !(after.norm === 'from' && tokens[c.end + 2] && FROM_PLACE_WORDS.has(tokens[c.end + 2].norm))) continue;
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
const digitsOf = (v) => toLatinDigits(String(v)).replace(/\D/g, '');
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

// exclude: values taken as the UAN or the amount (§3.11.2); a candidate with the same digits is never the number.
export function extractNumber(text, asked, exclude = []) {
  const tokens = tokenize(text);
  const ex = exclude.filter(Boolean).map(digitsOf);
  const cands = numberCandidates(tokens).filter((c) => !ex.includes(digitsOf(c.value)));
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
const DATE_KEYWORDS = new Set(['date', 'tareekh', 'तारीख', 'डेट'].map(normWord)); // डेट: §3.11.4 row C6 HD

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
export function ruleExtract(text, { asked = [], pendingSpecial = null, candidates = [], exclude = [] } = {}) {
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
    number: extractNumber(text, asked.includes('number'), exclude),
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

// ---- §3.11.4 number forms (12 Dec) ----

const HI_NUMBERS = [
  'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
  'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस', 'तीस',
  'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस', 'चालीस',
  'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास', 'पचास',
  'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ', 'साठ',
  'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी', 'नब्बे',
  'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
];
const HL_NUMBERS = [
  'ek', 'do', 'teen', 'chaar', 'paanch', 'chhah', 'saat', 'aath', 'nau', 'das',
  'gyarah', 'barah', 'terah', 'chaudah', 'pandrah', 'solah', 'satrah', 'atharah', 'unnis', 'bees',
  'ikkis', 'bais', 'teis', 'chaubis', 'pachchis', 'chhabbis', 'sattais', 'atthais', 'untis', 'tees',
  'iktis', 'battis', 'taintis', 'chauntis', 'paintis', 'chhattis', 'saintis', 'adtis', 'untalis', 'chalis',
  'iktalis', 'bayalis', 'taintalis', 'chawalis', 'paintalis', 'chhiyalis', 'saintalis', 'adtalis', 'unchas', 'pachas',
  'ikyavan', 'bavan', 'tirpan', 'chauvan', 'pachpan', 'chhappan', 'sattavan', 'atthavan', 'unsath', 'saath',
  'iksath', 'basath', 'tirsath', 'chausath', 'painsath', 'chhiyasath', 'sadsath', 'adsath', 'unhattar', 'sattar',
  'ikhattar', 'bahattar', 'tihattar', 'chauhattar', 'pachhattar', 'chhihattar', 'sathattar', 'athhattar', 'unyasi', 'assi',
  'ikyasi', 'bayasi', 'tirasi', 'chaurasi', 'pachasi', 'chhiyasi', 'sattasi', 'atthasi', 'navasi', 'nabbe',
  'ikyanve', 'baanve', 'tiranve', 'chauranve', 'pachanve', 'chhiyanve', 'sattanve', 'atthanve', 'ninyanve',
];
const EN_NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
// Other common spellings of the same words (assumption 6).
const NUMBER_VARIANTS = [
  ['पांच', 5], ['छः', 6], ['छे', 6], ['पन्द्रह', 15], ['char', 4], ['panch', 5], ['chhe', 6], ['che', 6], ['chah', 6],
  ['sat', 7], ['aath', 8], ['dus', 10], ['gyara', 11], ['bara', 12], ['pandra', 15], ['athara', 18], ['bis', 20],
  ['pachis', 25], ['pachees', 25], ['tis', 30], ['chaalis', 40], ['pachaas', 50], ['baavan', 52], ['sath', 60],
  ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90],
];
const NUMBER_WORDS = new Map([
  ...HI_NUMBERS.map((w, i) => [normWord(w), i + 1]),
  ...HL_NUMBERS.map((w, i) => [normWord(w), i + 1]),
  ...EN_NUMBERS.map((w, i) => [w, i + 1]),
  ...NUMBER_VARIANTS.map(([w, v]) => [normWord(w), v]),
]);
const ZERO_WORDS = new Set(['zero', 'shunya', 'shoonya', 'शून्य'].map(normWord));
const MULTIPLIERS = new Map([
  ['sau', 100], ['सौ', 100], ['hundred', 100],
  ['hazaar', 1000], ['hazar', 1000], ['hajar', 1000], ['हज़ार', 1000], ['हजार', 1000], ['thousand', 1000],
  ['lakh', 100000], ['lac', 100000], ['लाख', 100000], ['crore', 10000000], ['करोड़', 10000000],
].map(([w, v]) => [normWord(w), v]));

const isDigitToken = (t) => /^[0-9०-९]+$/.test(t.raw);

// The value of a single digit word (0-9), or null.
function digitWord(t) {
  if (ZERO_WORDS.has(t.norm)) return 0;
  const v = NUMBER_WORDS.get(t.norm);
  return v !== undefined && v <= 9 ? v : null;
}

// A number word 1-99, or a short digit token: its value, or null.
export function numberWordValue(t) {
  if (!t) return null;
  if (isDigitToken(t)) return Number(toLatinDigits(t.raw));
  const v = NUMBER_WORDS.get(t.norm);
  return v === undefined ? null : v;
}

// A number with at least one multiplier word starting at i ("पचास हज़ार", "दो हज़ार पच्चीस", "52 hazaar"):
// { value, end } or null.
function compoundAt(tokens, i) {
  let total = 0;
  let cur = null;
  let last = Infinity;
  let used = false;
  let k = i;
  for (; k < tokens.length; k += 1) {
    const t = tokens[k];
    const m = MULTIPLIERS.get(t.norm);
    const v = isDigitToken(t) ? (t.raw.length <= 3 ? Number(toLatinDigits(t.raw)) : null) : NUMBER_WORDS.get(t.norm);
    if (m !== undefined) {
      if (m === 100) {
        if (cur === null || cur >= 100) break;
        cur *= 100;
      } else {
        if (m >= last) break;
        total += (cur === null ? 1 : cur) * m;
        cur = null;
        last = m;
      }
      used = true;
    } else if (v !== undefined && v !== null && v < 100) {
      if (cur === null) cur = v;
      else if (cur >= 100 && cur % 100 === 0 && cur < 1000) cur += v;
      else break;
      if (isDigitToken(t) && !(tokens[k + 1] && MULTIPLIERS.has(tokens[k + 1].norm)) && !used) break;
    } else break;
  }
  if (!used) return null;
  // a trailing value word that was not followed by its multiplier is part of the number only after a multiplier
  return { value: total + (cur || 0), end: k - 1 };
}

// §3.11.4: the text with number forms written as Latin digits: ₹ as "Rs", digit groups split by Indian
// commas joined, runs of 4 or more digit words as one digit string, numbers with सौ/हज़ार/लाख, and a
// number word right before a month name. Every other word is left as it is.
export function normalizeNumbers(text) {
  const clean = String(text || '').replace(/['’`]/g, '').replace(/₹/g, ' Rs ')
    .replace(/(?<=[0-9०-९]),(?=[0-9०-९]{2,3}(?![0-9०-९]))/g, '');
  const toks = [...clean.matchAll(TOKEN_RE)].map((m) => ({ raw: m[0], norm: normWord(m[0]), index: m.index }));
  const out = [];
  let pos = 0;
  const put = (start, end, value) => {
    out.push(clean.slice(pos, toks[start].index), String(value));
    pos = toks[end].index + toks[end].raw.length;
  };
  for (let i = 0; i < toks.length; i += 1) {
    let j = i;
    while (j < toks.length && digitWord(toks[j]) !== null && !isDigitToken(toks[j])) j += 1;
    if (j - i >= 4) {
      put(i, j - 1, toks.slice(i, j).map(digitWord).join(''));
      i = j - 1;
      continue;
    }
    const c = compoundAt(toks, i);
    if (c) {
      put(i, c.end, c.value);
      i = c.end;
      continue;
    }
    const v = NUMBER_WORDS.get(toks[i].norm);
    if (v !== undefined && v <= 31 && toks[i + 1] && monthOf(toks[i + 1].norm)) put(i, i, v);
  }
  out.push(clean.slice(pos));
  return out.join('');
}

// ---- §3.11.2 PF facts (12 Dec) ----

const REJECT_WORDS = ['reject', 'rejected', 'rejection', 'खारिज', 'ख़ारिज', 'रिजेक्ट'];
const PENDING_WORDS = ['pending', 'under process', 'in process', 'process mein', 'atka', 'atak', 'stuck',
  'लंबित', 'पेंडिंग', 'अटका', 'अटकी', 'प्रोसेस में'];
const NEG_BEFORE = new Set(['not', 'no', 'never']);
const NEG_AFTER = new Set(['nahi', 'nahin', 'नहीं', 'नही'].map(normWord));
const AUX = new Set(['hai', 'है', 'tha', 'था', 'thi', 'थी', 'ho', 'हो', 'hua', 'हुआ', 'gaya', 'गया', 'gayi', 'गयी', 'गई',
  'raha', 'रहा', 'rahi', 'रही'].map(normWord));
const UAN_WORDS = ['uan', 'यूएएन', 'यू ए एन'];
const OFFICE_WORDS = new Set(['office', 'ऑफिस', 'दफ़्तर', 'daftar', 'दफ्तर'].map(normWord));
const RUPEE_BEFORE = new Set(['rs', 'inr', 'rupees', 'rupaye']); // "Rs 48000"
const RUPEE_AFTER = new Set(['rupees', 'rupee', 'rupaye', 'rupaiye', 'rupay', 'रुपये', 'रुपए', 'रुपया', 'rs'].map(normWord));
const AMOUNT_WORDS = new Set(['amount', 'राशि', 'अमाउंट', 'rashi'].map(normWord));
const FORM_WORDS = new Set(['form', 'फॉर्म', 'फ़ॉर्म'].map(normWord));
const FORMS = { 19: 'Form 19', '10c': 'Form 10C', 31: 'Form 31' };
const COUNT_WORDS = new Map([['once', 1], ['twice', 2], ['thrice', 3]]);
const TIMES_WORDS = new Set(['times', 'baar', 'बार'].map(normWord));
// Assumption 7: words that are never the office's place.
const PLACE_STOP = new Set(['the', 'a', 'an', 'my', 'our', 'to', 'in', 'at', 'of', 'from', 'for', 'is', 'was', 'it', 'and', 'also',
  'mera', 'meri', 'mere', 'मेरा', 'मेरी', 'मेरे', 'ka', 'ki', 'ke', 'का', 'की', 'के', 'wale', 'wala', 'waale', 'wali', 'वाले', 'वाला', 'वाली',
  'mein', 'me', 'में', 'se', 'से', 'ko', 'को', 'hai', 'है', 'tha', 'था', 'thi', 'ho', 'हो', 'pf', 'epf', 'epfo', 'पीएफ', 'ईपीएफओ', 'ईपीएफ',
  'baar', 'बार', 'gaya', 'गया', 'gayi', 'change', 'badlo', 'बदलो', 'बदलिए', 'बदलना', 'badal', 'बदल', 'badalna', 'kar', 'karo', 'कर', 'करो',
  'nahi', 'nahin', 'नहीं', 'नही', 'not', 'no', 'aur', 'और', 'ab', 'अब', 'wahi', 'office', 'ऑफिस', 'दफ़्तर', 'दफ्तर', 'daftar',
  'claim', 'क्लेम', 'amount', 'राशि', 'अमाउंट', 'uan', 'यूएएन', 'number', 'नंबर', 'date', 'डेट', 'तारीख', 'तारीख़', 'hata', 'हटा', 'do', 'दो',
  'please', 'kripya', 'कृपया', 'is', 'it', 'he', 'she', 'that', 'this', 'वो', 'वह', 'yeh', 'woh', 'ye', 'wo'].map(normWord));

// Tokens with clause numbers: a clause ends at a sentence break or a comma or semicolon (assumption 7).
function clauseTokens(text) {
  const clean = String(text || '').replace(/['’`]/g, '');
  const tokens = [];
  let clause = 0;
  let last = 0;
  for (const m of clean.matchAll(TOKEN_RE)) {
    if (/[।॥|?!.\n,;]/.test(clean.slice(last, m.index))) clause += 1;
    tokens.push({ raw: m[0], norm: normWord(m[0]), clause });
    last = m.index + m[0].length;
  }
  return tokens;
}

function phraseMatchesAt(tokens, i, phrases) {
  for (const p of phrases) {
    const pw = phraseWords(p);
    if (pw.every((w, k) => tokens[i + k] && tokens[i + k].norm === w)) return pw.length;
  }
  return 0;
}

function negatedAt(tokens, i, len) {
  if (tokens[i - 1] && NEG_BEFORE.has(tokens[i - 1].norm)) return true;
  let k = i + len;
  while (tokens[k] && AUX.has(tokens[k].norm)) k += 1;
  return Boolean(tokens[k] && NEG_AFTER.has(tokens[k].norm));
}

const isPlaceToken = (t) => t && /^[\p{L}][\p{L}\p{M}]*$/u.test(t.raw) && !PLACE_STOP.has(t.norm)
  && !NUMBER_WORDS.has(t.norm) && !MULTIPLIERS.has(t.norm) && !monthOf(t.norm);

// Story or answer: the word next to an office word (left first, then right), skipping at most two stop words, in the same clause.
function officeNear(tokens, i) {
  for (const dir of [-1, 1]) {
    let k = i + dir;
    for (let skipped = 0; tokens[k] && tokens[k].clause === tokens[i].clause; k += dir) {
      if (isPlaceToken(tokens[k])) return tokens[k].raw;
      if (OFFICE_WORDS.has(tokens[k].norm)) break;
      skipped += 1;
      if (skipped > 2) break;
    }
  }
  return null;
}

const OP_STARTS = new Set([...AMOUNT_WORDS, ...phraseWords(UAN_WORDS.join(' ')), ...['date', 'डेट', 'तारीख', 'number', 'नंबर', 'claim', 'क्लेम'].map(normWord)]);

// Correction: the last place after the office word (up to the next fact word) that is not followed by a negation (C4).
function officeInCorrection(tokens, i) {
  let found = null;
  for (let k = i + 1; k < tokens.length && !OP_STARTS.has(tokens[k].norm); k += 1) {
    if (isPlaceToken(tokens[k]) && !negatedAt(tokens, k, 1)) found = tokens[k].raw;
  }
  return found || officeNear(tokens, i);
}

function uanAt(tokens, i) {
  let k = i;
  let skipped = 0;
  while (tokens[k] && !isDigitToken(tokens[k]) && skipped < 4) { k += 1; skipped += 1; }
  let digits = '';
  while (tokens[k] && isDigitToken(tokens[k]) && digits.length < 12) { digits += toLatinDigits(tokens[k].raw); k += 1; }
  return digits.length === 12 ? { value: digits, found: true } : { value: null, found: digits.length > 0 };
}

function amountIn(tokens) {
  const num = (t) => (t && isDigitToken(t) && t.raw.length <= 12 ? toLatinDigits(t.raw).replace(/^0+(?=\d)/, '') : null);
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (AMOUNT_WORDS.has(t.norm)) {
      for (let k = i + 1; k <= i + 3 && tokens[k]; k += 1) if (num(tokens[k])) return num(tokens[k]);
    }
    if (RUPEE_BEFORE.has(t.norm) && num(tokens[i + 1])) return num(tokens[i + 1]);
    if (RUPEE_AFTER.has(t.norm) && num(tokens[i - 1])) return num(tokens[i - 1]);
  }
  return null;
}

// The facts of §3.11.2 in one transcript (after normalizeNumbers). correction: the C4 office rule.
// { uan, uan_tried, amount, status, rejection_count, rejection_date, office, form }; each null when not said.
export function pfFacts(text, { correction = false } = {}) {
  const tokens = clauseTokens(text);
  const sTokens = tokenize(text);
  const out = { uan: null, uan_tried: false, amount: amountIn(tokens), status: null, rejection_count: null, rejection_date: null, office: null, form: null };
  const rejectSentences = new Set();
  let pending = false;
  for (let i = 0; i < tokens.length; i += 1) {
    const ul = phraseMatchesAt(tokens, i, UAN_WORDS);
    if (ul && !out.uan) {
      const u = uanAt(tokens, i + ul);
      out.uan = u.value;
      out.uan_tried = out.uan_tried || u.found;
    }
    const rl = phraseMatchesAt(tokens, i, REJECT_WORDS);
    if (rl && !negatedAt(tokens, i, rl)) { out.status = 'rejected'; rejectSentences.add(sTokens[i].sentence); }
    const pl = phraseMatchesAt(tokens, i, PENDING_WORDS);
    if (pl && !negatedAt(tokens, i, pl)) pending = true;
    if (OFFICE_WORDS.has(tokens[i].norm) && !out.office) out.office = correction ? officeInCorrection(tokens, i) : officeNear(tokens, i);
    if (FORM_WORDS.has(tokens[i].norm) && tokens[i + 1]) {
      const f = FORMS[tokens[i + 1].norm.replace('-', '')];
      if (f) out.form = f;
    }
  }
  if (!out.status && pending) out.status = 'pending';
  // Count: in a sentence with a reject word (once, twice, thrice, {n} times, {n} baar, {n} बार).
  for (let i = 0; i < sTokens.length && out.rejection_count === null; i += 1) {
    if (!rejectSentences.has(sTokens[i].sentence)) continue;
    if (COUNT_WORDS.has(sTokens[i].norm)) out.rejection_count = COUNT_WORDS.get(sTokens[i].norm);
    else if (TIMES_WORDS.has(sTokens[i].norm)) {
      const v = numberWordValue(sTokens[i - 1]);
      if (v && v < 100 && sTokens[i - 1].sentence === sTokens[i].sentence) out.rejection_count = v;
    }
  }
  // Rejection date: "rejected on {date}" or "{date} को खारिज".
  if (rejectSentences.size) {
    const { dates } = findDates(sTokens);
    for (const d of dates) {
      const before = sTokens[d.start - 1];
      const near = (from, to) => sTokens.slice(Math.max(0, from), to).some((t, k) => phraseMatchesAt(sTokens, Math.max(0, from) + k, REJECT_WORDS));
      if (before && before.norm === 'on' && near(d.start - 4, d.start - 1)) { out.rejection_date = d.date; break; }
      const after = sTokens[d.end + 1];
      if (after && ['ko', normWord('को')].includes(after.norm) && near(d.end + 2, d.end + 5)) { out.rejection_date = d.date; break; }
    }
  }
  return out;
}

// ---- §3.11.4 corrections in everyday words (12 Dec) ----

const NUMBER_REMOVE_WORDS = new Set(['remove', 'delete', 'hata', 'hatao', 'hatado', 'हटा', 'हटाओ', 'हटाइए', 'हटाएं', 'हटाएँ'].map(normWord));
const CLAIM_WORDS = new Set(['number', 'नंबर', 'संख्या', 'claim', 'क्लेम', 'id', 'आईडी'].map(normWord));

// Every operation recognised in a read-back reply on the stuck path, in the order said (text after normalizeNumbers).
// Each op: { op, pos, ... }. ops: remove_question, uan_swap, remove_number, set_status, set_office, set_amount,
// set_date, set_uan, set_number, set_case.
export function ruleCorrections(text, caseId) {
  const tokens = tokenize(text);
  const words = tokens.map((t) => t.norm);
  const at = (pred) => words.findIndex(pred);
  const ops = [];
  const pf = pfFacts(text, { correction: true });
  const single = ruleCorrection(text);
  if (single.op === 'remove_question') ops.push({ op: 'remove_question', question: single.question, pos: at((w) => QUESTION_WORDS.has(w)) });
  const uanPos = words.findIndex((w, i) => phraseMatchesAt(tokens, i, UAN_WORDS));
  const numPos = at((w) => NUMBER_KEYWORDS.has(w));
  if (uanPos !== -1 && !pf.uan_tried && numPos !== -1) ops.push({ op: 'uan_swap', pos: Math.min(uanPos, numPos) });
  const remPos = at((w) => NUMBER_REMOVE_WORDS.has(w));
  if (remPos !== -1 && single.op !== 'remove_question' && words.some((w) => CLAIM_WORDS.has(w))) ops.push({ op: 'remove_number', pos: remPos });
  if (pf.status) {
    ops.push({ op: 'set_status', status: pf.status, count: pf.rejection_count, date: pf.rejection_date,
      pos: words.findIndex((w, i) => phraseMatchesAt(tokens, i, [...REJECT_WORDS, ...PENDING_WORDS])) });
  }
  const offPos = at((w) => OFFICE_WORDS.has(w));
  const rows = matchRows(text);
  if (offPos !== -1 && pf.office && !rows.some((id) => id !== 'pf')) ops.push({ op: 'set_office', office: pf.office, pos: offPos });
  if (pf.amount) ops.push({ op: 'set_amount', amount: pf.amount, pos: at((w) => AMOUNT_WORDS.has(w) || RUPEE_BEFORE.has(w) || RUPEE_AFTER.has(w)) });
  if (pf.uan) ops.push({ op: 'set_uan', uan: pf.uan, pos: uanPos });
  if (words.some((w) => DATE_KEYWORDS.has(w) || monthOf(w))) {
    const { dates } = findDates(tokens);
    if (dates.length) ops.push({ op: 'set_date', date: dates[0].date, pos: dates[0].start });
  }
  if (numPos !== -1) {
    const ex = [pf.uan, pf.amount].filter(Boolean);
    const c = numberCandidates(tokens).find((x) => !ex.includes(digitsOf(x.value)));
    if (c) ops.push({ op: 'set_number', number: c.value, pos: numPos });
  }
  if (rows.length === 1 && (rows[0] !== caseId || !ops.length)) ops.push({ op: 'set_case', case_id: rows[0], pos: at((w) => true) });
  return ops.sort((a, b) => a.pos - b.pos);
}

// ---- §3.11.5 progress facts and identifiers said in the story (12 Dec) ----

const POLICE_VERIFICATION = ['police verification', 'पुलिस वेरिफिकेशन'];
const DONE_WORDS = ['done', 'complete', 'completed', 'ho gaya', 'ho gayi', 'ho chuka', 'हो गया', 'हो गई', 'हो गयी', 'हो चुका', 'पूरा', 'clear', 'cleared'];
const NOT_DONE_WORDS = ['nahi', 'nahin', 'नहीं', 'नही', 'not', 'pending', 'पेंडिंग'];
const EVERIFY = ['e-verify', 'e-verified', 'everify', 'everified', 'e verify', 'e verified', 'ई-वेरिफाई', 'ई वेरिफाई'];
const BIOMETRIC = ['biometric', 'biometrics', 'बायोमेट्रिक'];
const DOCUMENTS = ['documents submitted', 'document submitted', 'submitted the documents', 'submitted documents', 'submitted all documents',
  'submitted all the documents', 'jama kar diye', 'jama kar diya', 'दस्तावेज़ जमा', 'कागज़ जमा'];
const PSK_WORDS = ['passport seva kendra', 'पासपोर्ट सेवा केंद्र', 'psk'];

// The §3.11.5 progress-fact ids said in a transcript, in the PROGRESS order (assumption 15).
export function progressFacts(text) {
  const tokens = tokenize(text);
  const out = new Set();
  for (let i = 0; i < tokens.length; i += 1) {
    const pv = phraseMatchesAt(tokens, i, POLICE_VERIFICATION);
    if (pv && !out.has('passport_done') && !out.has('passport_not_done')) {
      for (let k = i + pv; k < i + pv + 4 && k < tokens.length; k += 1) { // the first done-word or negation within 4 words
        if (phraseMatchesAt(tokens, k, NOT_DONE_WORDS)) { out.add('passport_not_done'); break; }
        if (phraseMatchesAt(tokens, k, DONE_WORDS)) { out.add('passport_done'); break; }
      }
    }
    const ev = phraseMatchesAt(tokens, i, EVERIFY);
    if (ev && !negatedAt(tokens, i, ev)) out.add('itr_everified');
    const bio = phraseMatchesAt(tokens, i, BIOMETRIC);
    if (bio && !negatedAt(tokens, i, bio)) out.add('aadhaar_biometric');
    const doc = phraseMatchesAt(tokens, i, DOCUMENTS);
    if (doc && !negatedAt(tokens, i, doc)) out.add('documents');
  }
  return ['passport_done', 'passport_not_done', 'itr_everified', 'aadhaar_biometric', 'documents'].filter((id) => out.has(id));
}

// Identifiers said in a story: the Passport Seva Kendra (the place word before it) and an assessment year (2025-26).
export function storyIdentifiers(text) {
  const tokens = clauseTokens(text);
  const out = {};
  for (let i = 0; i < tokens.length; i += 1) {
    if (!out.passport_psk && phraseMatchesAt(tokens, i, PSK_WORDS)) {
      let k = i - 1;
      while (tokens[k] && tokens[k].clause === tokens[i].clause && PLACE_STOP.has(tokens[k].norm) && k > i - 3) k -= 1;
      if (isPlaceToken(tokens[k]) && tokens[k].clause === tokens[i].clause) out.passport_psk = tokens[k].raw;
    }
    const ay = toLatinDigits(tokens[i].raw).match(/^(20\d{2})-(\d{2})$/);
    if (ay && !out.itr_ay && Number(ay[2]) === (Number(ay[1]) + 1) % 100) out.itr_ay = `${ay[1]}-${ay[2]}`;
  }
  return out;
}

// ---- §3.11.8 checks on LLM values (12 Dec) ----

// Every digit run of value (after number-form conversion) appears in text (already converted).
export function digitsSaid(value, text) {
  const runs = toLatinDigits(normalizeNumbers(String(value))).match(/\d+/g) || [];
  const said = toLatinDigits(String(text)).replace(/[\s,]/g, '');
  return runs.length > 0 && runs.every((r) => said.includes(r));
}

// A value (office, identifier) appears in text, case-insensitive.
export function valueSaid(value, text) {
  const v = String(value || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  return Boolean(v) && String(text).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').includes(v);
}

// A count n is said: as digits, a number word, or once/twice/thrice.
export function countSaid(n, text) {
  if (!Number.isInteger(n)) return false;
  return tokenize(text).some((t) => numberWordValue(t) === n || COUNT_WORDS.get(t.norm) === n);
}
