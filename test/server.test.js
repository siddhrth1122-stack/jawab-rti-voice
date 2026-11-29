// Server-side acceptance criteria: AC-1 (page), AC-30 (.ics), AC-41 (no keys to the browser), AC-44 (logs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { startApp, startStub, makeWav, toolUse } from './helpers.js';
import { buildIcs } from '../server/ics.js';
import { rowById } from '../public/engine/authorities.js';

test('AC-1: GET / returns 200 and the Jawab main screen with the hold-to-speak button', async () => {
  const app = await startApp({});
  try {
    const res = await fetch(`${app.base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/html/);
    const html = await res.text();
    assert.match(html, /<h1>Jawab<\/h1>/);
    assert.match(html, /<button id="hold"[^>]*aria-label="दबाइए और बोलिए \/ Tap and speak"/); // D-43 label
  } finally {
    await app.close();
  }
});

function unfold(ics) {
  return ics.replace(/\r\n /g, '').split('\r\n').filter(Boolean);
}

test('AC-30: the .ics has one all-day VEVENT on day 0 + 30 (Asia/Kolkata) with a 09:00 VALARM and the D-29 text', async () => {
  // 20:00 UTC on 28 Nov is 01:30 on 29 Nov in Asia/Kolkata.
  const ics = buildIcs(rowById('passport'), new Date('2026-11-28T20:00:00Z'), 'fixed');
  assert.ok(ics.endsWith('\r\n') && !/[^\r]\n/.test(ics));
  for (const raw of ics.split('\r\n')) assert.ok(Buffer.byteLength(raw) <= 75, raw);
  const lines = unfold(ics);
  assert.equal(lines.filter((l) => l === 'BEGIN:VEVENT').length, 1);
  assert.equal(lines.filter((l) => l === 'BEGIN:VALARM').length, 1);
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.ok(lines.includes('VERSION:2.0'));
  assert.ok(lines.includes('DTSTART;VALUE=DATE:20261229'));
  assert.ok(lines.includes('DTEND;VALUE=DATE:20261230'));
  assert.ok(lines.includes('TRIGGER;VALUE=DATE-TIME:20261229T033000Z'));
  const summary = lines.find((l) => l.startsWith('SUMMARY:'));
  assert.match(summary, /first appeal/);
  const desc = lines.find((l) => l.startsWith('DESCRIPTION:आज'));
  assert.ok(desc.includes('MEA - Consular\\, Passport & Visa Division (CPV)'));
  assert.ok(desc.includes('29-11-2026'));
  assert.ok(desc.includes('The CPIO had to reply within 30 days of filing.'));
  assert.ok(desc.includes('If no reply has come\\, you can file a first appeal from tomorrow\\, within 30 days.'));
  assert.ok(desc.includes('If you filed the RTI on a later date\\, these dates move by the same number of days.'));

  const app = await startApp({});
  try {
    const res = await fetch(`${app.base}/api/reminder.ics?case=pf`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'text/calendar; charset=utf-8');
    assert.match(res.headers.get('content-disposition'), /attachment; filename="jawab-rti-reminder\.ics"/);
    assert.equal((await fetch(`${app.base}/api/reminder.ics?case=state`)).status, 400);
  } finally {
    await app.close();
  }
});

async function servedFiles(base) {
  const engine = (await readdir(new URL('../public/engine/', import.meta.url))).map((f) => `/engine/${f}`);
  return ['/', '/styles.css', '/app.js', ...engine];
}

test('AC-41: no API key appears in any file or response sent to the browser', async () => {
  const anthropicKey = randomUUID();
  const wisprKey = randomUUID();
  const stub = await startStub((req) => (req.url === '/v1/messages'
    ? toolUse('record_correction', { op: 'none', number: null, date: null, case_id: null, question: null })
    : { status: 200, body: { text: 'ठीक है', detected_language: 'hi' } }));
  const app = await startApp({
    ANTHROPIC_API_KEY: anthropicKey, ANTHROPIC_BASE_URL: stub.url, WISPR_FLOW_API_KEY: wisprKey, WISPR_FLOW_API_URL: stub.url,
  });
  try {
    const responses = [];
    for (const p of [...await servedFiles(app.base), '/api/config', '/api/reminder.ics?case=pf', '/nope']) {
      responses.push(await fetch(`${app.base}${p}`));
    }
    responses.push(await fetch(`${app.base}/api/transcribe`, { method: 'POST', body: makeWav() }));
    responses.push(await fetch(`${app.base}/api/llm`, {
      method: 'POST', body: JSON.stringify({ task: 'correct', transcript: 'kuch aur', context: { case_id: 'pf', question_count: 4 } }),
    }));
    for (const r of responses) {
      const text = `${JSON.stringify([...r.headers])}${await r.text()}`;
      assert.ok(!text.includes(anthropicKey) && !text.includes(wisprKey), r.url);
    }
    assert.ok(stub.requests.some((q) => q.headers['x-api-key'] === anthropicKey)); // the key was in use
  } finally {
    await app.close();
    await stub.close();
  }
});

test('AC-44: server logs from a run contain no transcript or draft text', async () => {
  const secret = `गोपनीय-${randomUUID()}`;
  const stub = await startStub((req) => (req.url === '/v1/messages'
    ? toolUse('record_facts', {
      case_ids: ['pf'], pension_unspecified: false, state_matter: false, number: null, date: null,
      dont_know: [], still_missing: ['number', 'date'], prompt_hi: `${secret} हिंदी`, prompt_en: secret,
    })
    : { status: 200, body: { text: secret, detected_language: 'hi' } }));
  const app = await startApp({
    ANTHROPIC_API_KEY: randomUUID(), ANTHROPIC_BASE_URL: stub.url, WISPR_FLOW_API_KEY: randomUUID(), WISPR_FLOW_API_URL: stub.url,
  });
  try {
    await fetch(`${app.base}/api/transcribe`, { method: 'POST', body: makeWav() });
    await fetch(`${app.base}/api/llm`, {
      method: 'POST', body: JSON.stringify({ task: 'extract', transcript: `PF ${secret}`, context: { case_id: null, candidate_case_ids: [], missing: ['case', 'number', 'date'], last_asked: [] } }),
    });
    await fetch(`${app.base}/api/reminder.ics?case=pf`);
    await fetch(`${app.base}/api/llm`, { method: 'POST', body: `not json ${secret}` });
    assert.equal(app.logs.length, 4);
    assert.ok(app.logs.some((l) => l.includes('/api/llm 200') && l.includes('outcome=ok')));
    for (const line of app.logs) {
      assert.ok(!line.includes(secret) && !line.includes('गोपनीय'), line);
      assert.ok(!line.includes('Employees Provident Fund'), line);
    }
  } finally {
    await app.close();
    await stub.close();
  }
});
