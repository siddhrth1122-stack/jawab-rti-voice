// Packaging and notices: AC-2, AC-3, AC-4, AC-6, AC-7, AC-8.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

test('AC-2: docker-compose maps 3000:3000 and does not need a .env file', async () => {
  const compose = await read('docker-compose.yml');
  assert.match(compose, /- "3000:3000"/);
  assert.doesNotMatch(compose, /env_file/);
  for (const m of compose.matchAll(/\$\{([A-Z_]+)(:-)?\}/g)) assert.equal(m[2], ':-', `${m[1]} needs a default`);
});

test('AC-3: .env.example lists every variable the code reads, with placeholders and no real key', async () => {
  const example = await read('.env.example');
  const names = new Set();
  for (const f of await readdir(new URL('../server/', import.meta.url))) {
    const src = await read(`server/${f}`);
    for (const m of src.matchAll(/get\('([A-Z_]+)'\)/g)) names.add(m[1]);
    for (const m of src.matchAll(/process\.env\.([A-Z_]+)/g)) names.add(m[1]);
  }
  for (const n of ['ANTHROPIC_API_KEY', 'ANTHROPIC_MODEL', 'WISPR_FLOW_API_KEY']) assert.ok(names.has(n), n);
  for (const n of names) assert.match(example, new RegExp(`^${n}=`, 'm'), n);
  assert.doesNotMatch(example, /sk-ant-/);
});

test('AC-4: .gitignore excludes .env', async () => {
  assert.ok((await read('.gitignore')).split('\n').includes('.env'));
});

test('AC-6, AC-7 (changed 28 Nov): the legal notice is on the main, no-draft and output screens; the D-40 line is on the main screen', async () => {
  const html = await read('public/index.html');
  const section = (id) => html.split(`<section id="${id}"`)[1].split('</section>')[0];
  for (const id of ['s1', 's2', 's3']) assert.match(section(id), /data-pair="legal"/, id);
  assert.match(section('s1'), /data-pair="privacy"/);
  const strings = await read('public/engine/strings.js');
  assert.ok(strings.includes('Jawab drafts your RTI application. It does not give legal advice.'));
  assert.ok(strings.includes('Jawab आपका RTI आवेदन ड्राफ़्ट करता है। यह कानूनी सलाह नहीं देता।'));
  assert.ok(strings.includes("Jawab saves your details (name, address, phone) and your past RTIs only in this browser, not on any server. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic."));
});

test('AC-8: "key not set" exists only as the D-7i string, shown only in the no-speech-input state', async () => {
  assert.ok(!(await read('public/index.html')).includes('key not set'));
  const app = await read('public/app.js');
  assert.ok(!app.includes('key not set'));
  assert.equal(app.match(/S\.noSttKeyLine/g).length, 1);
  assert.match(app, /if \(kind === 'nostt'\) \{[^}]*S\.noSttKeyLine/);
});
