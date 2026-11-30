import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeText } from '../server/ics.js';

// Review 30 Nov, non-blocking 1: a lone CR in the department must not reach the .ics unescaped.
test('escapeText leaves no bare carriage return', () => {
  const out = escapeText('Ministry X\rEND:VEVENT\r\nY\nZ');
  assert.ok(!out.includes('\r'), JSON.stringify(out));
  assert.ok(!out.includes('\n'));
});
