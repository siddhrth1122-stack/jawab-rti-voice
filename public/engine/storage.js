// Browser-only storage (architecture §17). The only module that touches localStorage.
// The store is a parameter (default: globalThis.localStorage, read inside try). Never throws, never logs.

const DETAILS_KEY = 'jawab.details';

function resolve(store) {
  return store === undefined ? globalThis.localStorage : store;
}

const field = (v) => v === null || (typeof v === 'string' && v.trim() !== '');

// D-38 details { name, address, phone } or null. A bad or unknown value counts as absent (§17.1).
export function loadDetails(store) {
  try {
    const raw = resolve(store).getItem(DETAILS_KEY);
    if (raw === null || raw === undefined) return null;
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || v.v !== 1) return null;
    const { name, address, phone } = v;
    if (![name, address, phone].every(field)) return null;
    if (name === null && address === null && phone === null) return null;
    if (phone !== null && !/^[0-9]{10}$/.test(phone)) return null;
    return { name, address, phone };
  } catch {
    return null;
  }
}

// true when written. At least one field must be non-null (AC-62); otherwise nothing is written.
export function saveDetails(details, store) {
  try {
    const { name = null, address = null, phone = null } = details || {};
    if (name === null && address === null && phone === null) return false;
    resolve(store).setItem(DETAILS_KEY, JSON.stringify({ v: 1, name, address, phone }));
    return true;
  } catch {
    return false;
  }
}

export function deleteDetails(store) {
  try {
    resolve(store).removeItem(DETAILS_KEY);
    return true;
  } catch {
    return false;
  }
}

// ---- D-39 My RTIs (priority 3): key jawab.rtis, value { v: 1, entries }, newest first (§17.1) ----

const RTIS_KEY = 'jawab.rtis';
const ENTRY_FIELDS = ['id', 'created', 'label_hi', 'label_en', 'public_authority', 'ministry_department', 'hi', 'en'];

const isEntry = (e) => Boolean(e) && typeof e === 'object' && ENTRY_FIELDS.every((k) => typeof e[k] === 'string');

// Only the D-39 fields; nothing else (no transcript) is ever stored (AC-72).
const pick = (e) => Object.fromEntries(ENTRY_FIELDS.map((k) => [k, e[k]]));

function parseEntries(raw) {
  if (raw === null || raw === undefined) return [];
  try {
    const v = JSON.parse(raw);
    if (v && v.v === 1 && Array.isArray(v.entries) && v.entries.every(isEntry)) return v.entries.map(pick);
  } catch { /* not JSON: counts as absent */ }
  return [];
}

// Newest first. A read failure or a bad value counts as no entries.
export function listEntries(store) {
  try {
    return parseEntries(resolve(store).getItem(RTIS_KEY));
  } catch {
    return [];
  }
}

// Adds a new entry at index 0, or replaces only hi and en of the entry with the same id (§17.5).
// Re-reads the key in the same call, so another tab's entries are kept (§17.3). true when written.
export function upsertEntry(entry, store) {
  try {
    const st = resolve(store);
    const entries = parseEntries(st.getItem(RTIS_KEY));
    const e = pick(entry);
    if (!isEntry(e)) return false;
    const i = entries.findIndex((x) => x.id === e.id);
    if (i >= 0) entries[i] = { ...entries[i], hi: e.hi, en: e.en };
    else entries.unshift(e);
    st.setItem(RTIS_KEY, JSON.stringify({ v: 1, entries }));
    return true;
  } catch {
    return false;
  }
}

export function deleteEntry(id, store) {
  try {
    const st = resolve(store);
    const entries = parseEntries(st.getItem(RTIS_KEY)).filter((x) => x.id !== id);
    st.setItem(RTIS_KEY, JSON.stringify({ v: 1, entries }));
    return true;
  } catch {
    return false;
  }
}

export function deleteAllEntries(store) {
  try {
    resolve(store).removeItem(RTIS_KEY);
    return true;
  } catch {
    return false;
  }
}

// ---- dates (D-39): created is today in Asia/Kolkata, the appeal date is created + 30 days ----

const pad2 = (n) => String(n).padStart(2, '0');

// YYYY-MM-DD for the given instant in Asia/Kolkata, independent of the device time zone.
export function todayKolkata(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad2(t.getUTCMonth() + 1)}-${pad2(t.getUTCDate())}`;
}

export function toDmy(ymd) {
  const [y, m, d] = ymd.split('-');
  return `${d}-${m}-${y}`;
}

// ---- D-42 speaking language: key jawab.lang, the plain string "hi" or "en" (§17.1) ----

const LANG_KEY = 'jawab.lang';

// "hi", "en", or null when nothing (or anything else) is stored or the read fails.
export function loadLang(store) {
  try {
    const v = resolve(store).getItem(LANG_KEY);
    return v === 'hi' || v === 'en' ? v : null;
  } catch {
    return null;
  }
}

// true when written. On failure the choice is used for this visit only, with no message (D-42).
export function saveLang(lang, store) {
  try {
    if (lang !== 'hi' && lang !== 'en') return false;
    resolve(store).setItem(LANG_KEY, lang);
    return true;
  } catch {
    return false;
  }
}
