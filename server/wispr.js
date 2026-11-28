// POST /api/transcribe: Wispr Flow proxy (architecture §9.3, research.md §3).

// Upstream helpers, also used by llm.js (architecture §14: log only the error name and cause code).
export async function postJson(url, headers, body, timeoutMs) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

// Only the error name and cause code; never the message or any body.
export function errorOutcome(err) {
  const name = err && err.name ? String(err.name) : 'Error';
  const code = err && err.cause && err.cause.code ? String(err.cause.code) : null;
  const outcome = name === 'AbortError' || name === 'TimeoutError' ? 'timeout' : 'network';
  return { outcome, detail: `err=${name}${code ? ` code=${code}` : ''}` };
}

export const WISPR_TIMEOUT_MS = 20000;

// RIFF/WAVE, PCM (1), 1 channel, 16000 Hz, 16 bits per sample.
export function checkWav(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44) return false;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return false;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ' && off + 24 <= buf.length) {
      return buf.readUInt16LE(off + 8) === 1
        && buf.readUInt16LE(off + 10) === 1
        && buf.readUInt32LE(off + 12) === 16000
        && buf.readUInt16LE(off + 22) === 16;
    }
    off += 8 + size + (size % 2);
  }
  return false;
}

// Returns { status, body, log } where body is the JSON sent to the browser.
export async function transcribe(buf, config, timeoutMs = WISPR_TIMEOUT_MS) {
  const bytes = `bytes=${Buffer.isBuffer(buf) ? buf.length : 0}`;
  if (!config.wisprKey) return { status: 503, body: { error: 'stt_not_configured' }, log: bytes };
  if (!checkWav(buf)) return { status: 400, body: { error: 'bad_audio' }, log: `outcome=bad_audio ${bytes}` };
  const fail = (outcome) => ({ status: 502, body: { error: 'stt_failed' }, log: `outcome=${outcome} ${bytes}` });
  let res;
  try {
    res = await postJson(config.wisprUrl, { authorization: `Bearer ${config.wisprKey}` },
      { audio: buf.toString('base64'), language: ['hi', 'en'] }, timeoutMs);
  } catch (err) {
    const e = errorOutcome(err);
    return fail(`${e.outcome} ${e.detail}`);
  }
  if (!res.ok) return fail(`http_${res.status}`);
  let data;
  try {
    data = JSON.parse(res.text);
  } catch {
    return fail('bad_json');
  }
  if (!data || typeof data.text !== 'string') return fail('bad_json');
  const lang = typeof data.detected_language === 'string' ? data.detected_language : null;
  return { status: 200, body: { text: data.text, detected_language: lang }, log: `outcome=ok ${bytes}` };
}
