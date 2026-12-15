import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPETITION_DURATION_MS,
  formatCountdown,
  formatIST,
} from '../src/utils/timeUtils.js';

test('COMPETITION_DURATION_MS is exactly 01:00:30', () => {
  assert.equal(COMPETITION_DURATION_MS, 3630000);
  assert.equal(formatCountdown(COMPETITION_DURATION_MS), '01:00:30');
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(59000), '00:00:59');
});

test('formatIST formats timestamps in Asia/Kolkata with IST suffix', () => {
  // 2026-12-14T14:00:45Z -> 14 Dec 2026, 07:30:45 PM IST
  const sampleDate = new Date('2026-12-14T14:00:45.000Z');
  const formatted = formatIST(sampleDate);
  assert.match(formatted, /14 Dec 2026/);
  assert.match(formatted, /07:30:45 PM IST/i);
  assert.equal(formatIST(null), '—');
});
