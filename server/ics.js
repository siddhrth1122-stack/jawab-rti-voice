// GET /api/reminder.ics: day-30 first-appeal reminder (D-3, D-29, architecture §9.4, AC-30).

import { randomUUID } from 'node:crypto';

// Today's date in Asia/Kolkata as { y, m, d }, independent of the server time zone.
export function kolkataDate(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

function addDays({ y, m, d }, days) {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

const pad = (n, w = 2) => String(n).padStart(w, '0');
const ymd = (x) => `${x.y}${pad(x.m)}${pad(x.d)}`;

export function escapeText(s) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

// Fold at 75 octets without splitting a UTF-8 sequence (RFC 5545 §3.1).
export function foldLine(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // continuation lines start with a space
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export const SUMMARY = 'RTI: पहली अपील का रिमाइंडर / RTI: first appeal reminder';

export function description(row, day0) {
  const authority = `RTI: ${row.public_authority}${row.ministry_department ? `, ${row.ministry_department}` : ''}`; // D-67 Q-12
  return [
    `आज आपके RTI के 30 दिन पूरे हुए, अगर आपने इसे ${day0} को RTI Online पर फ़ाइल किया था।`,
    authority,
    'CPIO को फ़ाइल करने के 30 दिन के भीतर जवाब देना था।',
    'अगर जवाब नहीं आया है, तो आप कल से 30 दिन के भीतर पहली अपील फ़ाइल कर सकते हैं।',
    'अगर आपने RTI बाद की किसी तारीख़ को फ़ाइल किया था, तो ये तारीख़ें उतने ही दिन आगे खिसक जाएँगी।',
    '',
    `Today is 30 days since your RTI, if you filed it on RTI Online on ${day0}.`,
    authority,
    'The CPIO had to reply within 30 days of filing.',
    'If no reply has come, you can file a first appeal from tomorrow, within 30 days.',
    'If you filed the RTI on a later date, these dates move by the same number of days.',
  ].join('\n');
}

export function buildIcs(row, now = new Date(), uid = randomUUID()) {
  const day0 = kolkataDate(now);
  const event = addDays(day0, 30);
  const end = addDays(day0, 31);
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T`
    + `${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const day0Text = `${pad(day0.d)}-${pad(day0.m)}-${day0.y}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jawab//RTI reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@jawab`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(event)}`,
    `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${escapeText(SUMMARY)}`,
    `DESCRIPTION:${escapeText(description(row, day0Text))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(SUMMARY)}`,
    `TRIGGER;VALUE=DATE-TIME:${ymd(event)}T033000Z`, // 09:00 IST
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
