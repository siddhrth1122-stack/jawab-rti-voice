// Wispr Flow speech to text against a local stub: AC-42 and AC-43.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startApp, startStub, makeWav } from './helpers.js';
import { newSession, sttFailedView } from '../public/engine/dialogue.js';
import { S } from '../public/engine/strings.js';

const post = (base, body) => fetch(`${base}/api/transcribe`, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body });

test('AC-42: the server sends Wispr Flow a bearer header, base64 16 kHz mono 16-bit WAV and language ["hi","en"]', async () => {
  const key = randomUUID();
  const stub = await startStub(() => ({ status: 200, body: { id: 'x', text: 'मेरा पासपोर्ट अटका है', detected_language: 'hi', total_time: 1, generated_tokens: 3 } }));
  const app = await startApp({ WISPR_FLOW_API_KEY: key, WISPR_FLOW_API_URL: `${stub.url}/api/v1/dash/api` });
  try {
    const cfg = await (await fetch(`${app.base}/api/config`)).json();
    assert.deepEqual(cfg, { wispr: true, llm: false, stt: false, tts: false });
    const wav = makeWav();
    const res = await post(app.base, wav);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { text: 'मेरा पासपोर्ट अटका है', detected_language: 'hi' });
    const req = stub.requests[0];
    assert.equal(req.method, 'POST');
    assert.equal(req.url, '/api/v1/dash/api');
    assert.equal(req.headers.authorization, `Bearer ${key}`);
    const body = JSON.parse(req.body);
    assert.deepEqual(Object.keys(body).sort(), ['audio', 'language']);
    assert.deepEqual(body.language, ['hi', 'en']);
    const audio = Buffer.from(body.audio, 'base64');
    assert.ok(audio.equals(wav));
    assert.equal(audio.readUInt16LE(22), 1);
    assert.equal(audio.readUInt32LE(24), 16000);
    assert.equal(audio.readUInt16LE(34), 16);
    // Audio that is not 16 kHz mono 16-bit is refused before Wispr Flow is called.
    assert.equal((await post(app.base, makeWav({ rate: 44100 }))).status, 400);
    assert.equal((await post(app.base, makeWav({ channels: 2 }))).status, 400);
    assert.equal(stub.requests.length, 1);
  } finally {
    await app.close();
    await stub.close();
  }
});

test('AC-43: a Wispr Flow error gives 502 and the app asks the user to speak again', async () => {
  const stub = await startStub(() => ({ status: 500, body: { error: 'boom' } }));
  const app = await startApp({ WISPR_FLOW_API_KEY: randomUUID(), WISPR_FLOW_API_URL: stub.url });
  try {
    const res = await post(app.base, makeWav());
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'stt_failed' });
    assert.ok(app.logs.some((l) => l.includes('outcome=http_500')));
    // What the browser shows on that failure (D-7k) before switching to Chrome recognition (app.js).
    const view = sttFailedView(newSession());
    assert.deepEqual(view.promptPairs, [S.sttSpeakAgain]);
    assert.deepEqual(view.speak, [S.sttSpeakAgain.hi]);
  } finally {
    await app.close();
    await stub.close();
  }
});
