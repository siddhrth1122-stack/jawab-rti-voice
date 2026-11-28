// 28 Nov priority 3, My RTIs (AC-72 to AC-78), and the privacy line and README (AC-79 to AC-81).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { newSession, handleTranscript } from '../public/engine/dialogue.js';
import { buildOutput } from '../public/engine/template.js';
import { rowById } from '../public/engine/authorities.js';
import {
  listEntries, upsertEntry, deleteEntry, deleteAllEntries, todayKolkata, addDays, toDmy,
} from '../public/engine/storage.js';
import { S } from '../public/engine/strings.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const section = (html, id) => html.split(`<section id="${id}"`)[1].split('</section>')[0];
const fn = (src, name) => src.split(`function ${name}(`)[1].split('\n}\n')[0];

const DETAILS = { name: 'Ramesh Kumar', address: 'Gali 4, Karol Bagh, Delhi 110005', phone: '9876543210' };
const PF = ['Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi', 'claim id 123456789 hai', '12 March 2026 ko'];
const FIELDS = ['id', 'created', 'label_hi', 'label_en', 'public_authority', 'ministry_department', 'hi', 'en'];

function fakeStore() {
  const m = new Map();
  return {
    m,
    failNextSet: false,
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) {
      if (this.failNextSet) { this.failNextSet = false; throw new Error('quota'); }
      m.set(k, String(v));
    },
    removeItem(k) { m.delete(k); },
  };
}

const throwingStore = {
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('quota'); },
  removeItem() { throw new Error('blocked'); },
};

async function run(lines, opts = {}) {
  let s = newSession();
  let view;
  for (const line of lines) {
    const r = await handleTranscript(s, line, opts);
    s = r.session;
    view = r.view;
  }
  return { session: s, view };
}

// The entry app.js saveCurrentEntry builds for an output.
function entryFor(session, o, id, created) {
  const row = rowById(session.case_id);
  return {
    id, created, label_hi: row.label_hi, label_en: row.label_en,
    public_authority: o.public_authority, ministry_department: o.ministry_department, hi: o.hi, en: o.en,
  };
}

function decisionsHas(decisions, pair) {
  return decisions.includes(`${pair.hi} / ${pair.en}`);
}

test('AC-72: one entry with only the D-39 fields and the shown texts; details added later update that same entry', async () => {
  const { session: s, view } = await run([...PF, 'theek hai']);
  assert.equal(view.screen, 'output');
  assert.equal(newSession().rti_entry_id, null);
  const store = fakeStore();
  const o = view.output;
  assert.equal(upsertEntry({ ...entryFor(s, o, 'id-1', '2026-11-28'), transcript: PF[0] }, store), true);
  const raw = JSON.parse(store.m.get('jawab.rtis'));
  assert.equal(raw.v, 1);
  assert.equal(raw.entries.length, 1);
  assert.deepEqual(Object.keys(raw.entries[0]).sort(), [...FIELDS].sort());
  assert.ok(!store.m.get('jawab.rtis').includes(PF[0]));
  assert.equal(raw.entries[0].hi, o.hi);
  assert.equal(raw.entries[0].en, o.en);
  const withDetails = buildOutput(s, DETAILS); // AC-67, then the same id is upserted
  assert.equal(upsertEntry(entryFor(s, withDetails, 'id-1', '2026-12-01'), store), true);
  const after = listEntries(store);
  assert.equal(after.length, 1);
  assert.equal(after[0].en, withDetails.en);
  assert.equal(after[0].hi, withDetails.hi);
  assert.equal(after[0].created, '2026-11-28');
  const flaky = fakeStore(); // a failed first write followed by a successful one gives one entry
  flaky.failNextSet = true;
  assert.equal(upsertEntry(entryFor(s, o, 'id-2', '2026-11-28'), flaky), false);
  assert.equal(upsertEntry(entryFor(s, o, 'id-2', '2026-11-28'), flaky), true);
  assert.equal(listEntries(flaky).length, 1);
  const app = await read('public/app.js');
  assert.match(fn(app, 'renderOutput'), /saveCurrentEntry\(o\);/);
  assert.match(fn(app, 'saveCurrentEntry'), /if \(!session\.rti_entry_id\) session = \{ \.\.\.session, rti_entry_id: crypto\.randomUUID\(\) \}/);
});

test('AC-73: newest first, DD-MM-YYYY dates, appeal date + 30 days in Asia/Kolkata, empty and browser-only lines', async () => {
  const store = fakeStore();
  const base = { label_hi: 'a', label_en: 'b', public_authority: 'c', ministry_department: 'd', hi: 'h', en: 'e' };
  upsertEntry({ ...base, id: 'old', created: '2026-11-01' }, store);
  upsertEntry({ ...base, id: 'new', created: '2026-11-28' }, store);
  assert.deepEqual(listEntries(store).map((e) => e.id), ['new', 'old']);
  assert.equal(toDmy('2026-11-28'), '28-11-2026');
  assert.equal(addDays('2026-11-28', 30), '2026-12-28');
  assert.equal(addDays('2026-12-15', 30), '2027-01-14');
  assert.equal(addDays('2027-01-31', 30), '2027-03-02');
  assert.equal(todayKolkata(new Date('2026-11-28T19:00:00Z')), '2026-11-29'); // UTC and Kolkata dates differ here
  assert.equal(todayKolkata(new Date('2026-11-28T18:00:00Z')), '2026-11-28');
  for (const bad of ['{', '{"v":2,"entries":[]}', '{"v":1,"entries":[{"id":"x"}]}']) {
    const st = fakeStore();
    st.m.set('jawab.rtis', bad);
    assert.deepEqual(listEntries(st), [], bad);
  }
  const decisions = await read('docs/decisions.md');
  for (const k of ['myRtisButton', 'myRtis', 'rtisExplain', 'rtisEmpty', 'appealReminder']) {
    assert.ok(decisionsHas(decisions, S[k]), k);
  }
  const html = await read('public/index.html');
  assert.match(section(html, 's1'), /id="m0-buttons"[\s\S]*id="my-rtis"/);
  assert.match(section(html, 's5'), /data-pair="rtisExplain"/);
  assert.match(section(html, 's5'), /id="rti-empty"[^>]*data-pair="rtisEmpty"/);
  const app = await read('public/app.js');
  assert.match(fn(app, 'renderMain'), /const n = String\(listEntries\(\)\.length\)/);
  assert.match(fn(app, 'rtiLines'), /toDmy\(addDays\(e\.created, 30\)\)/);
});

test('AC-74: an entry returns its saved texts byte-equal, and the copy buttons copy exactly them', async () => {
  const store = fakeStore();
  const { session: s, view } = await run([...PF, 'theek hai'], { details: DETAILS });
  upsertEntry(entryFor(s, view.output, 'id-1', '2026-11-28'), store);
  const e = listEntries(store)[0];
  assert.equal(e.hi, view.output.hi);
  assert.equal(e.en, view.output.en);
  const app = await read('public/app.js');
  const open = fn(app, 'openEntry');
  assert.match(open, /\$\('e-copy-hi'\)\.onclick = \(\) => copy\(e\.hi, 'e-copy-hi-msg'\)/);
  assert.match(open, /\$\('e-copy-en'\)\.onclick = \(\) => copy\(e\.en, 'e-copy-en-msg'\)/);
  assert.match(app, /\$\('e-back'\)\.addEventListener\('click', openList\)/);
});

test('AC-75: Delete this RTI and Delete all need a confirm press, and remove entries from storage', async () => {
  const store = fakeStore();
  const base = { label_hi: 'a', label_en: 'b', public_authority: 'c', ministry_department: 'd', hi: 'h', en: 'e', created: '2026-11-28' };
  for (const id of ['1', '2', '3']) upsertEntry({ ...base, id }, store);
  assert.equal(deleteEntry('2', store), true);
  assert.deepEqual(listEntries(store).map((e) => e.id), ['3', '1']);
  assert.equal(deleteAllEntries(store), true);
  assert.deepEqual(listEntries(store), []);
  assert.ok(!store.m.has('jawab.rtis'));
  const decisions = await read('docs/decisions.md');
  for (const k of ['deleteRti', 'deleteAll', 'confirmDelete']) assert.ok(decisionsHas(decisions, S[k]), k);
  const app = await read('public/app.js');
  assert.match(fn(app, 'deleteAllClick'), /if \(!rc\.listConfirm\) \{\s*rc\.listConfirm = true;[\s\S]*return;/);
  assert.match(fn(app, 'deleteEntryClick'), /if \(!rc\.entryConfirm\) \{\s*rc\.entryConfirm = true;[\s\S]*return;/);
});

test('AC-76: entries survive a reload, and Start again deletes neither entries nor details', async () => {
  const store = fakeStore();
  const base = { label_hi: 'a', label_en: 'b', public_authority: 'c', ministry_department: 'd', hi: 'h', en: 'e', created: '2026-11-28' };
  upsertEntry({ ...base, id: '1' }, store);
  const reloaded = { ...fakeStore(), m: store.m };
  reloaded.getItem = (k) => (store.m.has(k) ? store.m.get(k) : null);
  assert.equal(listEntries(reloaded).length, 1);
  const app = await read('public/app.js');
  const body = fn(app, 'startAgain');
  for (const f of ['deleteDetails', 'deleteEntry', 'deleteAllEntries', 'saveDetails', 'upsertEntry', 'localStorage']) {
    assert.ok(!body.includes(f), f);
  }
});

test('AC-77: a throwing localStorage never throws; the save-failure message is D-39', async () => {
  const base = { label_hi: 'a', label_en: 'b', public_authority: 'c', ministry_department: 'd', hi: 'h', en: 'e', created: '2026-11-28' };
  assert.equal(upsertEntry({ ...base, id: '1' }, throwingStore), false);
  assert.deepEqual(listEntries(throwingStore), []);
  assert.equal(deleteEntry('1', throwingStore), false);
  assert.equal(deleteAllEntries(throwingStore), false);
  assert.ok(decisionsHas(await read('docs/decisions.md'), S.rtiSaveFailed));
  const html = await read('public/index.html');
  assert.match(section(html, 's3'), /class="card next-step"><\/div>\s*<div id="rti-save-failed" class="card message"[^>]*data-pair="rtiSaveFailed" hidden>/);
  assert.match(fn(await read('public/app.js'), 'saveCurrentEntry'), /\$\('rti-save-failed'\)\.hidden = ok;/);
});

test('AC-78: storage makes no request, and no LLM call receives a saved entry\'s text', async () => {
  const storage = await read('public/engine/storage.js');
  assert.ok(!/fetch|XMLHttpRequest|sendBeacon|WebSocket|import /.test(storage));
  const sent = [];
  const llm = async (task, transcript, context) => {
    sent.push(JSON.stringify({ task, transcript, context }));
    throw new Error('stub: fall back to rules');
  };
  const { session: s, view } = await run([...PF, 'theek hai'], { details: DETAILS, llm });
  assert.ok(sent.length > 0);
  const store = fakeStore();
  upsertEntry(entryFor(s, view.output, 'id-1', '2026-11-28'), store);
  const e = listEntries(store)[0];
  const lines = [...e.hi.split('\n'), ...e.en.split('\n')].filter((l) => l.length > 20);
  for (const body of sent) for (const l of lines) assert.ok(!body.includes(l), l);
});

test('AC-79: the main screen shows the D-40 line for D-38 and D-39; "saves nothing" is in no served file', async () => {
  const decisions = await read('docs/decisions.md');
  const tpl = decisions.split('The template is: "')[1].split('"\n')[0];
  const [tHi, tEn] = tpl.split(' / Jawab saves');
  const xHi = 'आपकी जानकारी (नाम, पता, फ़ोन) और आपके पिछले RTI';
  const xEn = 'your details (name, address, phone) and your past RTIs';
  assert.ok(decisions.includes(`D-38 and D-39: "${xHi}" / "${xEn}"`));
  assert.equal(S.privacy.hi, tHi.replace('{X_hi}', xHi));
  assert.equal(S.privacy.en, `Jawab saves${tEn}`.replace('{X_en}', xEn));
  assert.match(section(await read('public/index.html'), 's1'), /data-pair="privacy"/);
  const files = ['index.html', 'styles.css', 'app.js', ...(await readdir(new URL('../public/engine/', import.meta.url))).map((f) => `engine/${f}`)];
  for (const f of files) {
    const src = await read(`public/${f}`);
    assert.ok(!src.includes('saves nothing') && !src.includes('कुछ भी सेव नहीं करता'), f);
  }
});

test('AC-80: README states what is stored, where, how to delete it, and that spoken details go through speech-to-text', async () => {
  const readme = await read('README.md');
  assert.ok(!readme.includes('saves nothing'));
  assert.match(readme, /priority 2 \(My details, D-38\) and priority 3 \(My RTIs, D-39\)/);
  assert.match(readme, /only in your browser's `localStorage`, never on a server/);
  assert.match(readme, /"Delete my details"/);
  assert.match(readme, /"Delete this RTI" and "Delete all"/);
  assert.match(readme, /clear this site's data in your browser/);
  assert.match(readme, /still go through speech-to-text/);
});

test('AC-81: the details screen shows the D-38 line and the My RTIs list the D-39 line', async () => {
  const html = await read('public/index.html');
  const decisions = await read('docs/decisions.md');
  assert.match(section(html, 's4'), /data-pair="detailsExplain"/);
  assert.match(section(html, 's5'), /data-pair="rtisExplain"/);
  for (const k of ['detailsExplain', 'rtisExplain']) {
    assert.ok(decisions.includes(S[k].hi) && decisions.includes(S[k].en), k);
    assert.match(S[k].en, /saved only in this browser\. Clearing this browser's data deletes them\./);
  }
  assert.ok(decisionsHas(decisions, S.pastRtisNote)); // AC-70, checked now that P3 ships
  assert.match(section(html, 's4'), /id="d-past-note"[^>]*data-pair="pastRtisNote"/);
  assert.match(fn(await read('public/app.js'), 'renderDetailsReview'), /\$\('d-past-note'\)\.hidden = !page\.details;/);
});
