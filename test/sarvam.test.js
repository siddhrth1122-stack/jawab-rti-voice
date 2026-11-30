// Sarvam AI speech to text (Change B, AC-118 to AC-123) against a local stub. No real network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { startApp, startStub, makeWav } from './helpers.js';
import { sarvamTranscribe } from '../server/sarvam.js';
import { readConfig } from '../server/config.js';
import { S, privacyPair } from '../public/engine/strings.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const post = (base, body, lang = 'hi-IN') => fetch(`${base}/api/transcribe${lang ? `?lang=${lang}` : ''}`, {
  method: 'POST', headers: { 'content-type': 'audio/wav' }, body,
});
const form = (req) => new Response(req.raw, { headers: { 'content-type': req.headers['content-type'] } }).formData();
const sttEnv = (key) => ({ STT_PROVIDER: 'sarvam', STT_API_KEY: key });
const getConfig = async (base) => (await fetch(`${base}/api/config`)).json();

test('AC-118: /api/config returns stt true only with STT_PROVIDER=sarvam and a non-empty STT_API_KEY', async () => {
  const cases = [
    [{}, false],
    [{ STT_PROVIDER: 'sarvam' }, false],
    [{ STT_PROVIDER: 'sarvam', STT_API_KEY: '   ' }, false],
    [{ STT_PROVIDER: 'other', STT_API_KEY: 'k' }, false],
    [{ STT_API_KEY: 'k' }, false],
    [{ STT_PROVIDER: ' sarvam ', STT_API_KEY: 'k' }, true],
  ];
  for (const [env, stt] of cases) {
    const app = await startApp(env);
    try {
      const cfg = await getConfig(app.base);
      assert.equal(cfg.stt, stt, JSON.stringify(env));
      assert.equal(cfg.wispr, false);
      assert.equal(cfg.llm, false);
    } finally {
      await app.close();
    }
  }
  const example = await read('.env.example');
  assert.match(example, /^STT_PROVIDER=sarvam$/m);
  assert.match(example, /^STT_API_KEY=$/m); // D-68 Q-S6: left empty
  assert.equal(readConfig({ STT_PROVIDER: 'sarvam', STT_API_KEY: '' }).sttKey, null);
  const compose = await read('docker-compose.yml');
  assert.match(compose, /STT_PROVIDER: \$\{STT_PROVIDER:-\}/);
  assert.match(compose, /STT_API_KEY: \$\{STT_API_KEY:-\}/);
  const readme = await read('README.md');
  assert.ok(readme.includes('`STT_PROVIDER`') && readme.includes('`STT_API_KEY`'));
  assert.ok(readme.includes('Sarvam AI (when `STT_PROVIDER` and `STT_API_KEY` are set), then Wispr Flow (when its key is set), then the browser\'s own speech recognition where it exists, then typing'));
});

test('AC-119, AC-120: Sarvam gets the WAV, lang and key; Wispr is not called; the text comes back', async () => {
  const key = randomUUID();
  const wisprKey = randomUUID();
  const sarvam = await startStub(() => ({ status: 200, body: { request_id: 'r', transcript: ' मेरा पासपोर्ट अटका है ', language_code: 'hi-IN' } }));
  const wispr = await startStub(() => ({ status: 200, body: { text: 'wispr', detected_language: 'hi' } }));
  const app = await startApp({ ...sttEnv(key), WISPR_FLOW_API_KEY: wisprKey, WISPR_FLOW_API_URL: wispr.url }, { sarvamBaseUrl: sarvam.url });
  try {
    assert.deepEqual(await getConfig(app.base), { wispr: true, llm: false, stt: true });
    const wav = makeWav();
    for (const lang of ['hi-IN', 'en-IN']) {
      const res = await post(app.base, wav, lang);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { text: 'मेरा पासपोर्ट अटका है', detected_language: null });
    }
    assert.equal(wispr.requests.length, 0);
    assert.equal(sarvam.requests.length, 2);
    for (const [i, lang] of ['hi-IN', 'en-IN'].entries()) {
      const req = sarvam.requests[i];
      assert.equal(req.url, '/speech-to-text');
      assert.equal(req.headers['api-subscription-key'], key);
      const f = await form(req);
      assert.equal(f.get('language_code'), lang);
      assert.equal(f.get('model'), 'saaras:v4');
      assert.equal(f.get('mode'), 'transcribe');
      const audio = Buffer.from(await f.get('file').arrayBuffer());
      assert.ok(audio.subarray(44).equals(wav.subarray(44)));
      assert.equal(audio.readUInt16LE(22), 1);
      assert.equal(audio.readUInt32LE(24), 16000);
      assert.equal(audio.readUInt16LE(34), 16);
    }
    // a bad lang or bad audio is refused before Sarvam is called
    assert.equal((await post(app.base, wav, 'fr-FR')).status, 400);
    assert.equal((await post(app.base, makeWav({ rate: 44100 }))).status, 400);
    assert.equal(sarvam.requests.length, 2);
    // AC-120: the key is in no response or served file
    const engine = (await readdir(new URL('../public/engine/', import.meta.url))).map((x) => `/engine/${x}`);
    const responses = [];
    for (const p of ['/', '/styles.css', '/app.js', ...engine, '/api/config']) responses.push(await fetch(`${app.base}${p}`));
    responses.push(await post(app.base, wav));
    for (const r of responses) {
      const text = `${JSON.stringify([...r.headers])}${await r.text()}`;
      assert.ok(!text.includes(key), r.url);
    }
    // AC-120: the log has no transcript, no audio and no key
    for (const line of app.logs) {
      assert.ok(!line.includes('पासपोर्ट') && !line.includes(key) && !line.includes('lang='), line);
    }
    assert.ok(app.logs.some((l) => l.includes('provider=sarvam pieces=1 outcome=ok')));
  } finally {
    await app.close();
    await sarvam.close();
    await wispr.close();
  }
});

test('AC-120: the transcribe path imports no file-writing module', async () => {
  const src = await read('server/sarvam.js');
  assert.ok(!/node:fs|from 'fs'|console\./.test(src));
});

test('AC-120: an error, a timeout or bad JSON gives an error status, and the next call goes to Sarvam again', async () => {
  let mode = 'error';
  const sarvam = await startStub(async () => {
    if (mode === 'error') return { status: 500, body: { error: { message: 'boom' } } };
    if (mode === 'slow') { await new Promise((r) => setTimeout(r, 300)); return { status: 200, body: { transcript: 'late' } }; }
    if (mode === 'badjson') return { status: 200, body: { nope: 1 } };
    return { status: 200, body: { transcript: 'ठीक है' } };
  });
  const config = { ...readConfig(sttEnv('k')), sarvamBaseUrl: sarvam.url };
  try {
    let r = await sarvamTranscribe(makeWav(), 'hi-IN', config);
    assert.equal(r.status, 502);
    assert.deepEqual(r.body, { error: 'stt_failed' });
    assert.match(r.log, /outcome=http_500/);
    mode = 'slow';
    r = await sarvamTranscribe(makeWav(), 'hi-IN', config, { timeoutMs: 50 });
    assert.equal(r.status, 502);
    assert.match(r.log, /outcome=timeout/);
    mode = 'badjson';
    r = await sarvamTranscribe(makeWav(), 'hi-IN', config);
    assert.equal(r.status, 502);
    assert.match(r.log, /outcome=bad_json/);
    mode = 'ok';
    r = await sarvamTranscribe(makeWav(), 'hi-IN', config);
    assert.equal(r.status, 200);
    assert.equal(r.body.text, 'ठीक है');
    assert.equal(sarvam.requests.length, 4);
    for (const [status, outcome] of [[403, 'bad_key'], [402, 'no_credits'], [429, 'rate_limited']]) {
      const s = await startStub(() => ({ status, body: {} }));
      try {
        const x = await sarvamTranscribe(makeWav(), 'hi-IN', { ...config, sarvamBaseUrl: s.url });
        assert.match(x.log, new RegExp(`outcome=${outcome}`));
      } finally {
        await s.close();
      }
    }
  } finally {
    await sarvam.close();
  }
  // What the browser does on that failure: D-7k with the type box, staying on the provider (app.js).
  const app = await read('public/app.js');
  assert.match(app, /if \(page\.stt === 'server'\) \{ \/\/ D-64: D-7k with the type box; the next recording uses the provider again\n\s+present\(sttFailedView\(session, page\.details, speakLang\(\)\)\);/);
  assert.match(app, /if \(page\.stt === 'server'\) \{ \/\/ D-64: stays on the provider\n\s+renderDetailsCapture\(dc\.field, S\.sttSpeakAgain\);/);
});

test('D-68 Q-S1: long audio is cut into equal pieces under 29 s, sent in parallel, joined in order; empty pieces are skipped', async () => {
  const seen = [];
  const sarvam = await startStub(async (req) => {
    const f = await form(req);
    const audio = Buffer.from(await f.get('file').arrayBuffer());
    seen.push(audio.readUInt32LE(40));
    const first = audio.readInt16LE(44);
    return { status: 200, body: { transcript: first === 3 ? '  ' : `p${first}` } };
  });
  const config = { ...readConfig(sttEnv('k')), sarvamBaseUrl: sarvam.url };
  try {
    // 70 s: three pieces of 23.33 s. Each piece's first sample marks it.
    const samples = 16000 * 70;
    const wav = makeWav({ samples });
    const per = Math.ceil(samples / 3);
    for (let i = 0; i < 3; i += 1) wav.writeInt16LE(i + 1, 44 + i * per * 2);
    let r = await sarvamTranscribe(wav, 'hi-IN', config);
    assert.equal(r.status, 200);
    assert.equal(r.body.text, 'p1 p2'); // piece 3 came back empty and is skipped
    assert.match(r.log, /pieces=3/);
    assert.deepEqual(seen.sort((a, b) => a - b), [(samples - 2 * per) * 2, per * 2, per * 2]);
    assert.ok(seen.every((b) => b <= 928000));
    // 120 s at the 4 MiB limit: five pieces
    seen.length = 0;
    r = await sarvamTranscribe(makeWav({ samples: 16000 * 120 }), 'hi-IN', config);
    assert.match(r.log, /pieces=5/);
    // D-68: every piece empty gives the empty transcript (the app shows D-7b)
    const empty = makeWav({ samples: 1600 });
    empty.writeInt16LE(3, 44);
    r = await sarvamTranscribe(empty, 'hi-IN', config);
    assert.equal(r.status, 200);
    assert.equal(r.body.text, '');
  } finally {
    await sarvam.close();
  }
  // any piece with an HTTP error fails the whole request
  let n = 0;
  const flaky = await startStub(() => { n += 1; return n === 2 ? { status: 503, body: {} } : { status: 200, body: { transcript: 'x' } }; });
  try {
    const r = await sarvamTranscribe(makeWav({ samples: 16000 * 70 }), 'hi-IN', { ...config, sarvamBaseUrl: flaky.url });
    assert.equal(r.status, 502);
    assert.match(r.log, /outcome=http_503/);
  } finally {
    await flaky.close();
  }
});

test('AC-119, AC-121, AC-122: browser engine order, recorder and recording limit (app.js)', async () => {
  const app = await read('public/app.js');
  assert.match(app, /page\.stt = page\.config\.stt \? 'server' : \(page\.config\.wispr \? 'wispr' : \(SR \? 'chrome' : 'none'\)\);/);
  assert.match(app, /recorder = page\.stt === 'wispr' \|\| page\.stt === 'server' \? wisprRecorder\(\) : chromeRecorder\(\);/);
  assert.match(app, /fetchWithTimeout\(`\/api\/transcribe\?lang=\$\{page\.lang === 'en' \? 'en-IN' : 'hi-IN'\}`/);
  assert.match(app, /const MAX_RECORD_MS = 120000;/);
  assert.match(app, /recordTimer = setTimeout\(onRelease, MAX_RECORD_MS\);/);
  // AC-122: no "key not set" text for the STT key
  const strings = await read('public/engine/strings.js');
  assert.ok(!/STT_API_KEY|Sarvam[^\n]*key not set/i.test(strings + app));
});

test('AC-123: the privacy line names Sarvam AI only when stt is true', () => {
  assert.deepEqual(privacyPair({ stt: false }), S.privacy);
  const p = privacyPair({ stt: true });
  assert.ok(p.hi.includes('आपकी आवाज़ Google (Chrome), Wispr Flow या Sarvam AI को जाती है'));
  assert.ok(p.en.includes('Your voice goes to Google (Chrome), Wispr Flow or Sarvam AI,'));
  assert.equal(p.hi, S.privacy.hi.replace('Google (Chrome) या Wispr Flow', 'Google (Chrome), Wispr Flow या Sarvam AI'));
  assert.equal(p.en, S.privacy.en.replace('Google (Chrome) or Wispr Flow', 'Google (Chrome), Wispr Flow or Sarvam AI'));
});

test('AC-123: the README says audio goes to the provider when its key is set and is not stored', async () => {
  const readme = await read('README.md');
  assert.ok(readme.includes("Sarvam AI (when its key is set, the audio goes through this app's server to Sarvam AI and is not stored)"));
});
