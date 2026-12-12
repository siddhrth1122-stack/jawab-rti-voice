// Output-screen acceptance criteria: AC-23 to AC-29.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, handleTranscript } from '../public/engine/dialogue.js';
import { renderDraft, readyCheck, buildOutput } from '../public/engine/template.js';
import { AUTHORITIES } from '../public/engine/authorities.js';
import { S, QUESTIONS } from '../public/engine/strings.js';

async function output(lines) {
  let session = newSession();
  for (const l of [...lines, 'theek hai']) session = (await handleTranscript(session, l)).session;
  return { session, out: buildOutput(session) };
}

function session(over) {
  return { ...newSession(), phase: 'output', case_id: 'pf', accepted: true, ...over };
}

test('AC-23: both texts follow the D-1 template', () => {
  const d = renderDraft(session({ number: '12345', date: { day: 12, month: 3, year: 2026 }, status: 'pending' })); // AC-167: pf follows §3.11.2
  assert.equal(d.en, [
    'To,', 'The Central Public Information Officer,',
    'Employees Provident Fund Organisation, Ministry of Labour & Employment', '',
    'Subject: Request for information under Section 6(1) of the Right to Information Act, 2005', '',
    'Sir/Madam,',
    'I applied for a PF claim on 12 March 2026 (application/claim number: 12345). It has not been decided yet. Please provide the following information:',
    '', ...[1, 2, 3, 4].map((n) => `${n}. ${QUESTIONS.en[n]}`), '',
    'If this information is held by another public authority, please transfer this application to it under Section 6(3) of the Act.',
  ].join('\n'));
  assert.ok(d.hi.startsWith('सेवा में,\nकेंद्रीय जन सूचना अधिकारी,\nEmployees Provident Fund Organisation, Ministry of Labour & Employment\n'));
  assert.ok(d.hi.includes('मैंने 12 मार्च 2026 को पीएफ दावे के लिए आवेदन किया था (आवेदन/दावा संख्या: 12345)। इस पर अब तक निर्णय नहीं हुआ है।'));
  for (const n of [1, 2, 3, 4]) assert.ok(d.hi.includes(`${n}. ${QUESTIONS.hi[n]}`));
});

test('AC-24 (changed 28 Nov): no details saved, no block', async () => {
  const { session: s } = await output(['Mera PF ka paisa March se atka hai', 'claim id 123456789, 12 March 2026']);
  const out = buildOutput(s, null);
  for (const t of [out.hi, out.en]) {
    assert.doesNotMatch(t, /name:|address|phone|mobile|signature|yours faithfully|applicant/i);
    assert.doesNotMatch(t, /नाम:|पता:|मोबाइल|हस्ताक्षर|भवदीय/);
  }
});

test('AC-25: numbers and date parts come from the transcripts; missing parts leave no placeholder', async () => {
  const lines = ['Mera PF ka paisa March se atka hai', 'claim id 123456789 hai, aavedan 12 March 2026 ko kiya tha'];
  const { out } = await output(lines);
  const said = lines.join(' ');
  for (const t of [out.hi, out.en]) for (const part of ['123456789', '12', '2026']) {
    assert.ok(t.includes(part) && said.includes(part));
  }
  const none = renderDraft(session({ status: 'pending' })); // AC-167: pf follows §3.11.2
  for (const t of [none.hi, none.en]) assert.doesNotMatch(t, /[{}]|undefined|null|N\/A|संख्या:/);
  assert.ok(none.en.includes('I applied for a PF claim. It has not been decided yet.'));
  assert.ok(none.hi.includes('मैंने पीएफ दावे के लिए आवेदन किया था। इस पर'));
  const month = renderDraft(session({ date: { day: null, month: 3, year: 2026 } }));
  assert.ok(month.hi.includes('मैंने मार्च 2026 में पीएफ दावे') && month.en.includes('a PF claim in March 2026.'));
});

test('AC-26: the output shows the row authority and ministry exactly as in D-5', () => {
  const d5 = {
    pf: ['Ministry of Labour & Employment', 'Employees Provident Fund Organisation'],
    passport: ['Ministry of External Affairs', 'MEA - Consular, Passport & Visa Division (CPV)'],
    itr: ['Department of Revenue', 'Central Board of Direct Taxes'],
    civil_pension: ['Department of Expenditure', 'Central Pension Accounting Office'],
    nps: ['Department of Financial Services', 'Pension Fund Regulatory and Development Authority'],
    esi: ['Ministry of Labour & Employment', 'Employees State Insurance Corporation'],
    aadhaar: ['Ministry of Electronics & Information Technology', 'Unique Identification Authority of India'],
    post: ['Department of Posts', 'Department of Posts'],
  };
  assert.deepEqual(AUTHORITIES.map((r) => r.id), Object.keys(d5));
  for (const [id, [md, pa]] of Object.entries(d5)) {
    const out = buildOutput(session({ case_id: id }));
    assert.equal(out.ministry_department, md);
    assert.equal(out.public_authority, pa);
  }
});

test('AC-27: fee Rs 10 and the D-7n BPL line', () => {
  assert.equal(S.fee.en, 'Fee: Rs 10');
  assert.equal(S.bpl.en, 'BPL card holders pay no fee; tick BPL on RTI Online and upload the BPL card or certificate.');
});

test('AC-28 (changed 29 Nov): eight D-48 filing steps in the required order', () => {
  const steps = buildOutput(session({ case_id: 'passport' })).steps.map((s) => s.en);
  assert.equal(steps.length, 8);
  assert.match(steps[0], /rtionline\.gov\.in.*Submit Request/);
  assert.match(steps[1], /guidelines/);
  assert.match(steps[2], /email ID \(required\).*security code.*OTP/);
  assert.equal(steps[3], 'Choose the Ministry/Department "Ministry of External Affairs", then the Public Authority "MEA - Consular, Passport & Visa Division (CPV)".');
  assert.match(steps[4], /name, address, PIN code, citizenship and whether you are BPL/);
  assert.match(steps[5], /Paste the copied English RTI text.*Do not paste the Hindi text/);
  assert.match(steps[6], /Pay Rs 10.*BPL/);
  assert.match(steps[7], /Submit, and note the registration number/);
});

test('AC-29: Ready to file is Yes only when all six checks pass, otherwise the failed checks are named', () => {
  assert.deepEqual(readyCheck(session({})), { ready: true, failed: [], badChars: [] });
  assert.deepEqual(readyCheck(session({ accepted: false })).failed, [2]);
  assert.deepEqual(readyCheck(session({ number: 'x'.repeat(3000) })).failed, [4]);
  const out = buildOutput(session({ accepted: false }));
  assert.equal(out.ready, false);
  assert.deepEqual(out.failedChecks, [{ hi: 'आपने ड्राफ़्ट स्वीकार किया', en: 'You accepted the draft' }]);
  assert.equal(S.readyYes.en, 'Ready to file: Yes');
  assert.equal(S.readyNo.en, 'Ready to file: No');
});
