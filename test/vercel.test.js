// Vercel wiring (architecture §19.10, D-68 Q-S5): thin api/ functions over the one handler; Docker unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

async function serve(fn) {
  const server = http.createServer(fn);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}

test('Vercel: each api/ function routes to its own path through handleRequest, whatever the URL', async () => {
  const files = (await readdir(new URL('../api/', import.meta.url))).sort();
  assert.deepEqual(files, ['config.js', 'llm.js', 'reminder.js', 'speak.js', 'transcribe.js']);
  for (const f of files) {
    const src = await read(`api/${f}`);
    assert.match(src, /export default \(req, res\) => handleRequest\(req, res, readConfig\(\), console\.log, '\/api\/[a-z.]+'\);/);
  }
  const config = await serve((await import('../api/config.js')).default);
  const reminder = await serve((await import('../api/reminder.js')).default);
  const speak = await serve((await import('../api/speak.js')).default);
  try {
    const c = await fetch(`${config.base}/api/config`);
    assert.equal(c.status, 200);
    assert.deepEqual(Object.keys(await c.json()).sort(), ['llm', 'stt', 'tts', 'wispr']);
    const r = await fetch(`${reminder.base}/api/reminder?case=pf`); // after the vercel.json rewrite
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /text\/calendar/);
    assert.equal((await fetch(`${speak.base}/api/speak`)).status, 405);
  } finally {
    await config.close();
    await reminder.close();
    await speak.close();
  }
});

test('Vercel: vercel.json per §19.10 and D-68 Q-S5; nothing in server/ imports api/; the Dockerfile does not copy api/', async () => {
  const v = JSON.parse(await read('vercel.json'));
  assert.equal(v.outputDirectory, 'public');
  assert.deepEqual(v.rewrites, [{ source: '/api/reminder.ics', destination: '/api/reminder' }]);
  assert.equal(v.functions['api/transcribe.js'].maxDuration, 60);
  assert.equal(v.functions['api/speak.js'].maxDuration, 60);
  assert.equal(v.functions['api/llm.js'].maxDuration, 20);
  for (const f of await readdir(new URL('../server/', import.meta.url))) {
    assert.ok(!(await read(`server/${f}`)).includes('../api/'), f);
  }
  const docker = await read('Dockerfile');
  assert.ok(!/api\/|vercel\.json/.test(docker));
  assert.equal(JSON.parse(await read('package.json')).engines.node, '24.x');
});

test('Vercel: security headers on every path, and the microphone stays allowed for this site', async () => {
  const v = JSON.parse(await read('vercel.json'));
  const rule = (v.headers || []).find((h) => h.source === '/(.*)');
  assert.ok(rule, 'a headers rule for every path');
  const got = Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
  assert.equal(got['X-Content-Type-Options'], 'nosniff');
  assert.equal(got['X-Frame-Options'], 'DENY');
  assert.equal(got['Referrer-Policy'], 'no-referrer');
  assert.match(got['Permissions-Policy'], /(^|, )microphone=\(self\)(,|$)/);
  assert.match(got['Permissions-Policy'], /camera=\(\)/);
  assert.match(got['Permissions-Policy'], /geolocation=\(\)/);
});
