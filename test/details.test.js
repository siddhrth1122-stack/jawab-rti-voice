// 28 Nov priority 2, my details: AC-61 to AC-71, and known issue K1 (assumptions.md "28 Nov change: plan", T2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newSession, handleTranscript } from '../public/engine/dialogue.js';
import { readyCheck, buildOutput } from '../public/engine/template.js';
import { cleanName, cleanAddress, cleanMobile, isDontKnow } from '../public/engine/extract.js';
import { loadDetails, saveDetails, deleteDetails } from '../public/engine/storage.js';
import { S, CHECK_NAMES } from '../public/engine/strings.js';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

function session(over) {
  return { ...newSession(), phase: 'output', case_id: 'pf', accepted: true, ...over };
}

test('K1: an address containing "nullah" does not fail D-6 check 3', () => {
  const details = { name: 'Ramesh Kumar', address: 'Gali 4, near nullah, Delhi 110006', phone: '9876543210' };
  assert.ok(!readyCheck(session({}), details).failed.includes(3), JSON.stringify(readyCheck(session({}), details)));
});

const DETAILS = { name: 'Ramesh Kumar', address: 'Gali 4, Karol Bagh, Delhi 110005', phone: '9876543210' };
const PF = ['Mera PF ka paisa March se atka hai, do baar office gaya, koi jawab nahi', 'claim id 123456789 hai', '12 March 2026 ko'];

function fakeStore() {
  const m = new Map();
  return {
    m,
    calls: 0,
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { this.calls += 1; m.set(k, String(v)); },
    removeItem(k) { m.delete(k); },
  };
}

const throwingStore = {
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('quota'); },
  removeItem() { throw new Error('blocked'); },
};

const section = (html, id) => html.split(`<section id="${id}"`)[1].split('</section>')[0];
const BLOCK_EN = 'Yours faithfully,\nApplicant:\nName: Ramesh Kumar\nAddress: Gali 4, Karol Bagh, Delhi 110005\nMobile: 9876543210';
const BLOCK_HI = 'भवदीय,\nआवेदक:\nनाम: Ramesh Kumar\nपता: Gali 4, Karol Bagh, Delhi 110005\nमोबाइल: 9876543210';

async function run(lines, opts = {}) {
  let s = newSession();
  const views = [];
  for (const line of lines) {
    const r = await handleTranscript(s, line, opts);
    s = r.session;
    views.push(r.view);
  }
  return { session: s, view: views.at(-1), views };
}

test('AC-61: My details on S1, Add my details on S3, and the details screen has no tracker', async () => {
  const html = await read('public/index.html');
  assert.match(section(html, 's1'), /id="my-details"[^>]*data-pair="myDetails"/);
  assert.match(section(html, 's3'), /id="add-details"[^>]*data-pair="addDetails"/);
  assert.ok(!section(html, 's4').includes('tracker'));
  assert.deepEqual(S.myDetails, { hi: 'मेरी जानकारी', en: 'My details' });
  assert.deepEqual(S.addDetails, { hi: 'अपनी जानकारी RTI में जोड़ें', en: 'Add my details to the RTI' });
  const app = await read('public/app.js');
  assert.match(app, /\$\('add-details'\)\.hidden = Boolean\(page\.details\)/);
});

test('AC-62: D-38 wording word for word, D-7l skips, and Save is refused with all fields skipped', async () => {
  const decisions = await read('docs/decisions.md');
  const keys = ['myDetails', 'detailsExplain', 'detailsNext', 'promptName', 'promptAddress', 'promptMobile', 'labelName',
    'labelAddress', 'labelMobile', 'skip', 'skipped', 'speakAgain', 'save', 'saved', 'deleteDetails', 'confirmDelete',
    'back', 'addDetails', 'mobileMessage', 'storageFailed'];
  for (const k of keys) assert.ok(decisions.includes(`${S[k].hi} / ${S[k].en}`), k);
  assert.ok(isDontKnow('pata nahi'));
  assert.ok(isDontKnow('पता नहीं'));
  const store = fakeStore();
  assert.equal(saveDetails({ name: null, address: null, phone: null }, store), false);
  assert.equal(store.calls, 0);
  const app = await read('public/app.js');
  assert.match(app, /\$\('d-save'\)\.disabled = FIELDS\.every\(\(f\) => dc\.values\[f\] === null\)/);
});

test('AC-63: mobile cleaning per D-38', () => {
  for (const t of ['98765 43210', '+91 98765 43210', '098765 43210', '९८७६५ ४३२१०']) {
    assert.deepEqual(cleanMobile(t), { value: '9876543210', reason: null }, t);
  }
  assert.deepEqual(cleanMobile('98765'), { value: null, reason: 'mobile' });
  assert.ok(S.mobileMessage.hi && S.mobileMessage.en);
});

test('AC-64: name and address cleaning per D-38', () => {
  assert.equal(cleanName('मेरा नाम रमेश कुमार है').value, 'रमेश कुमार');
  assert.equal(cleanName('my name is Ramesh Kumar').value, 'Ramesh Kumar');
  assert.deepEqual(cleanAddress('Delhi'), { value: null, reason: 'short' });
  assert.equal(cleanAddress('mera pata Gali 4, Delhi 110006').value, 'Gali 4, Delhi 110006');
});

test('AC-65: saved details load back, and the next output contains them', async () => {
  const store = fakeStore();
  assert.equal(saveDetails(DETAILS, store), true);
  assert.deepEqual(JSON.parse(store.m.get('jawab.details')), { v: 1, ...DETAILS });
  const loaded = loadDetails(store);
  assert.deepEqual(loaded, DETAILS);
  const { session: s } = await run([...PF, 'theek hai'], { details: loaded });
  const out = buildOutput(s, loaded);
  for (const t of [out.hi, out.en]) for (const v of Object.values(DETAILS)) assert.ok(t.includes(v), v);
  for (const bad of ['{', '{"v":2,"name":"x","address":null,"phone":null}', '{"v":1,"name":null,"address":null,"phone":null}']) {
    const st = fakeStore();
    st.m.set('jawab.details', bad);
    assert.equal(loadDetails(st), null, bad);
  }
});

test('AC-66: both texts end with the D-38 block; skipped lines are absent; check 4 counts the block', async () => {
  const s = session({ number: '123456789', date: { day: 12, month: 3, year: 2026 } });
  const out = buildOutput(s, DETAILS);
  const plain = buildOutput(s, null);
  assert.equal(out.en, `${plain.en}\n\n${BLOCK_EN}`);
  assert.equal(out.hi, `${plain.hi}\n\n${BLOCK_HI}`);
  assert.ok(plain.en.endsWith('under Section 6(3) of the Act.'));
  const partial = buildOutput(s, { name: 'रमेश कुमार', address: null, phone: '9876543210' });
  // Changed 29 Nov (D-48, AC-89): a Devanagari name is left out of the English block only.
  assert.ok(partial.en.endsWith('\n\nYours faithfully,\nApplicant:\nMobile: 9876543210'));
  assert.ok(partial.hi.endsWith('\n\nभवदीय,\nआवेदक:\nनाम: रमेश कुमार\nमोबाइल: 9876543210'));
  assert.ok(!/Address:|पता:/.test(partial.en + partial.hi));
  const long = buildOutput(s, { name: null, address: 'Gali '.repeat(600), phone: null });
  assert.equal(long.ready, false);
  assert.deepEqual(long.failedChecks, [CHECK_NAMES[4]]);
  assert.equal(plain.ready, true);
  const rb = await run(PF, { details: DETAILS });
  assert.ok(rb.view.draftHi.endsWith(BLOCK_HI)); // the read-back screen shows the block in the Hindi draft
});

test('AC-67: adding details from the output screen rebuilds both texts and re-runs the checks', () => {
  const s = session({ number: '123456789', date: { day: 12, month: 3, year: 2026 } });
  const before = buildOutput(s, null);
  assert.ok(!before.en.includes('Yours faithfully'));
  const after = buildOutput(s, DETAILS);
  assert.ok(after.en.endsWith(BLOCK_EN) && after.hi.endsWith(BLOCK_HI));
  const pad = 3000 - [...before.en].length - 40;
  const near = buildOutput(s, { name: null, address: `${'x'.repeat(pad)} y`, phone: null });
  assert.equal(before.ready, true);
  assert.equal(near.ready, false);
  assert.deepEqual(near.failedChecks, [CHECK_NAMES[4]]);
});

test('AC-68: no saved name, address or mobile number is ever spoken in a full run', async () => {
  const details = { name: 'Ramesh Kumar', address: 'Gali 4, Karol Bagh, Delhi 110005', phone: '9812345670' };
  const { views } = await run([...PF, 'number badlo, number hai 55555', 'kuch aur baat', 'theek hai'], { details });
  assert.equal(views.at(-1).screen, 'output');
  const spoken = views.flatMap((v) => v.speak || []);
  assert.ok(spoken.length > 5);
  for (const line of spoken) for (const v of Object.values(details)) assert.ok(!line.includes(v), line);
  for (const v of views.slice(0, -1)) assert.ok(v.speak.every((l) => !l.includes('भवदीय')));
});

test('AC-69: in LLM mode nothing sent to the LLM contains the block or the details', async () => {
  const sent = [];
  const llm = async (task, transcript, context) => {
    sent.push(JSON.stringify({ task, transcript, context }));
    throw new Error('stub: fall back to rules');
  };
  const { view } = await run([...PF, 'theek hai'], { details: DETAILS, llm });
  assert.equal(view.screen, 'output');
  assert.ok(view.output.en.endsWith(BLOCK_EN));
  assert.ok(sent.length > 0);
  for (const body of sent) {
    for (const v of [...Object.values(DETAILS), 'Yours faithfully', 'भवदीय']) assert.ok(!body.includes(v), body);
  }
  const app = await read('public/app.js');
  assert.equal(app.match(/'\/api\/llm'/g).length, 1);
  assert.match(app, /body: JSON\.stringify\(\{ task, transcript, context \}\)/);
  assert.match(app, /const forDetails = inCapture\(\);[\s\S]*if \(forDetails\) \{\s*onDetailsResult\(result\);\s*return;/);
});

test('AC-70: Delete my details removes the key; the next output has no block', () => {
  const store = fakeStore();
  saveDetails(DETAILS, store);
  assert.equal(deleteDetails(store), true);
  assert.ok(!store.m.has('jawab.details'));
  const loaded = loadDetails(store);
  assert.equal(loaded, null);
  assert.ok(!buildOutput(session({}), loaded).en.includes('Yours faithfully'));
  assert.deepEqual(S.deleteDetails, { hi: 'मेरी जानकारी मिटाएँ', en: 'Delete my details' });
  assert.deepEqual(S.confirmDelete, { hi: 'पक्का मिटाएँ?', en: 'Confirm delete' });
});

test('AC-71: a throwing localStorage never throws, and the details are still used in the texts', () => {
  assert.equal(saveDetails(DETAILS, throwingStore), false);
  assert.equal(loadDetails(throwingStore), null);
  assert.equal(deleteDetails(throwingStore), false);
  assert.ok(buildOutput(session({}), DETAILS).en.endsWith(BLOCK_EN));
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('site data blocked'); } });
  try {
    assert.equal(saveDetails(DETAILS), false);
    assert.equal(loadDetails(), null);
    assert.equal(deleteDetails(), false);
  } finally {
    if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
    else delete globalThis.localStorage;
  }
  assert.deepEqual(S.storageFailed, {
    hi: 'इस ब्राउज़र में सेव नहीं हो सका। यह सिर्फ़ अभी के लिए इस्तेमाल होगा।',
    en: 'Could not save in this browser. It will be used for this visit only.',
  });
});

test('AC-62: each accepted transcript stays shown until the next answer, or on the review screen', async () => {
  const app = await read('public/app.js');
  const fn = (name) => app.split(`function ${name}(`)[1].split('\n}\n')[0];
  assert.ok(!fn('nextField').includes("dc.transcript = ''"), 'nextField clears the accepted transcript');
  assert.ok(fn('renderDetailsReview').includes('showDetailsTranscript()'), 'the review does not show the last transcript');
});
