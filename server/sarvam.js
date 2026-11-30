// Sarvam AI speech to text and text to speech (architecture §19.3, §19.4; D-64, D-66, D-68).
// Audio and text are held in memory for the request only: never written to disk or logged (D-10).

import { postJson, errorOutcome, checkWav } from './wispr.js';

export const STT_TIMEOUT_MS = 30000; // D-64: each provider call
export const PIECE_BYTES = 928000; // 29 s of 16 kHz mono 16-bit PCM (D-67 Q-13)
export const TTS_TEXT_LIMIT = 2500; // research.md: Sarvam's per-call text limit
export const TTS_DEADLINE_MS = 9000; // architecture §19.4, under the browser's 10 s wait
export const TTS_AUDIO_LIMIT = 4 * 1024 * 1024;
export const SPEAKER = { 'hi-IN': 'priya', 'en-IN': 'priya' }; // D-68 Q-S2
export const LANGS = ['hi-IN', 'en-IN'];

export const sttConfigured = (config) => config.sttProvider === 'sarvam' && Boolean(config.sttKey);

// The data chunk of a RIFF/WAVE buffer, found by walking the chunks as checkWav does.
export function wavChunks(buf) {
  let fmt = null;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = buf.subarray(off + 8, Math.min(buf.length, off + 8 + size));
    if (id === 'data') return { fmt, data: buf.subarray(off + 8, Math.min(buf.length, off + 8 + size)) };
    off += 8 + size + (size % 2);
  }
  return { fmt, data: null };
}

export function wavFile(fmt, data) {
  const b = Buffer.alloc(20 + fmt.length + 8);
  b.write('RIFF', 0, 'ascii');
  b.writeUInt32LE(b.length - 8 + data.length, 4);
  b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii');
  b.writeUInt32LE(fmt.length, 16);
  fmt.copy(b, 20);
  b.write('data', 20 + fmt.length, 'ascii');
  b.writeUInt32LE(data.length, 24 + fmt.length);
  return Buffer.concat([b, data]);
}

const PCM16K = (() => {
  const f = Buffer.alloc(16);
  f.writeUInt16LE(1, 0);
  f.writeUInt16LE(1, 2);
  f.writeUInt32LE(16000, 4);
  f.writeUInt32LE(32000, 8);
  f.writeUInt16LE(2, 12);
  f.writeUInt16LE(16, 14);
  return f;
})();

// D-68 Q-S1: n = ceil(bytes / 29 s) equal pieces, cut on sample boundaries.
export function splitPcm(pcm, pieceBytes = PIECE_BYTES) {
  const n = Math.max(1, Math.ceil(pcm.length / pieceBytes));
  const samples = pcm.length / 2;
  const per = Math.ceil(samples / n);
  const pieces = [];
  for (let i = 0; i < n; i += 1) {
    const part = pcm.subarray(i * per * 2, Math.min(pcm.length, (i + 1) * per * 2));
    if (part.length) pieces.push(wavFile(PCM16K, part));
  }
  return pieces;
}

function upstreamOutcome(status) {
  if (status === 403) return 'bad_key';
  if (status === 402) return 'no_credits';
  if (status === 429) return 'rate_limited';
  return `http_${status}`;
}

async function sttPiece(piece, lang, config, timeoutMs) {
  const form = new FormData();
  form.append('file', new Blob([piece], { type: 'audio/wav' }), 'audio.wav');
  form.append('model', 'saaras:v4');
  form.append('mode', 'transcribe');
  form.append('language_code', lang);
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  let res;
  let text;
  try {
    res = await fetch(`${config.sarvamBaseUrl}/speech-to-text`, {
      method: 'POST', headers: { 'api-subscription-key': config.sttKey }, body: form, signal: ac.signal,
    });
    text = await res.text();
  } catch (err) {
    const e = errorOutcome(err);
    return { fail: `${e.outcome} ${e.detail}` };
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) return { fail: upstreamOutcome(res.status) };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { fail: 'bad_json' };
  }
  if (!data || typeof data.transcript !== 'string') return { fail: 'bad_json' };
  return { text: data.transcript.trim() };
}

// POST /api/transcribe on the Sarvam path. Returns { status, body, log }.
export async function sarvamTranscribe(buf, lang, config, { timeoutMs = STT_TIMEOUT_MS, pieceBytes = PIECE_BYTES } = {}) {
  const bytes = `bytes=${Buffer.isBuffer(buf) ? buf.length : 0}`;
  const tag = `provider=sarvam`;
  if (!LANGS.includes(lang)) return { status: 400, body: { error: 'bad_request' }, log: `${tag} outcome=bad_request ${bytes}` };
  const { data } = checkWav(buf) ? wavChunks(buf) : {};
  if (!data || data.length === 0 || data.length % 2) {
    return { status: 400, body: { error: 'bad_audio' }, log: `${tag} outcome=bad_audio ${bytes}` };
  }
  const pieces = splitPcm(data, pieceBytes);
  const results = await Promise.all(pieces.map((p) => sttPiece(p, lang, config, timeoutMs)));
  const failed = results.findIndex((r) => r.fail);
  if (failed >= 0) {
    return {
      status: 502, body: { error: 'stt_failed' },
      log: `${tag} pieces=${pieces.length} piece=${failed} outcome=${results[failed].fail} ${bytes}`,
    };
  }
  const text = results.map((r) => r.text).filter(Boolean).join(' ');
  return { status: 200, body: { text, detected_language: null }, log: `${tag} pieces=${pieces.length} outcome=${text ? 'ok' : 'empty'} ${bytes}` };
}

// Greedy split at spaces into parts of at most limit characters; a longer word is cut at the limit.
export function splitText(text, limit = TTS_TEXT_LIMIT) {
  const parts = [];
  let cur = '';
  for (let word of text.split(/\s+/).filter(Boolean)) {
    while ([...word].length > limit) {
      if (cur) { parts.push(cur); cur = ''; }
      const chars = [...word];
      parts.push(chars.slice(0, limit).join(''));
      word = chars.slice(limit).join('');
    }
    if (!word) continue;
    const next = cur ? `${cur} ${word}` : word;
    if ([...next].length > limit) {
      parts.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) parts.push(cur);
  return parts;
}

// POST /api/speak. Returns { status, body, type, log } where body is a Buffer (audio) or an object (JSON).
export async function sarvamSpeak(input, config, { limit = TTS_TEXT_LIMIT, deadlineMs = TTS_DEADLINE_MS } = {}) {
  if (!sttConfigured(config)) return { status: 503, body: { error: 'tts_not_configured' }, log: 'outcome=not_configured' };
  const text = input && typeof input.text === 'string' ? input.text.trim() : '';
  const lang = input && input.lang;
  if (!text || [...text].length > TTS_TEXT_LIMIT || !LANGS.includes(lang)) {
    return { status: 400, body: { error: 'bad_request' }, log: 'outcome=bad_request' };
  }
  const parts = splitText(text, limit);
  const tag = `parts=${parts.length} chars=${[...text].length}`;
  const fail = (outcome) => ({ status: 502, body: { error: 'tts_failed' }, log: `${tag} outcome=${outcome}` });
  const started = Date.now();
  const wavs = [];
  for (const part of parts) {
    const left = deadlineMs - (Date.now() - started);
    if (left <= 0) return fail('timeout');
    let res;
    try {
      res = await postJson(`${config.sarvamBaseUrl}/text-to-speech`, { 'api-subscription-key': config.sttKey }, {
        text: part, language_code: lang, model: 'bulbul:v3', speaker: SPEAKER[lang],
        speech_sample_rate: 22050, output_audio_codec: 'wav',
      }, left);
    } catch (err) {
      const e = errorOutcome(err);
      return fail(`${e.outcome} ${e.detail}`);
    }
    if (!res.ok) return fail(upstreamOutcome(res.status));
    let data;
    try {
      data = JSON.parse(res.text);
    } catch {
      return fail('bad_json');
    }
    const b64 = data && Array.isArray(data.audios) ? data.audios[0] : null;
    if (typeof b64 !== 'string' || !b64) return fail('no_audio');
    const wav = Buffer.from(b64, 'base64');
    if (wav.length < 12 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') return fail('no_audio');
    const c = wavChunks(wav);
    if (!c.fmt || !c.data || !c.data.length) return fail('no_audio');
    wavs.push({ wav, ...c });
  }
  let out;
  if (wavs.length === 1) out = wavs[0].wav;
  else {
    if (wavs.some((w) => !w.fmt.equals(wavs[0].fmt))) return fail('no_audio');
    out = wavFile(wavs[0].fmt, Buffer.concat(wavs.map((w) => w.data)));
  }
  if (out.length > TTS_AUDIO_LIMIT) return fail('audio_too_large');
  return { status: 200, body: out, type: 'audio/wav', log: `${tag} outcome=ok` };
}
