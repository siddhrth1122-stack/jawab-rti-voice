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
