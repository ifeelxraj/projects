import test from 'node:test';
import assert from 'node:assert/strict';
import { windows, hours, quarter, face } from '../common-hours/common_hours_windows.mjs';
const h = (z, d, f, t) => hours(z, d, quarter(f), quarter(t));
const span = (a, b) => ({ start: Date.parse(a + 'Z'), end: Date.parse(b + 'Z') });
test('spring gap is not booked as elapsed time; adjacent real quarters still form an hour', () => {
  const a = h('America/New_York', 64, '01:30', '03:30'),
    b = h('UTC', 64, '05:00', '10:00');
  assert.deepEqual(windows('2026-03-08', 60, a, b), [
    span('2026-03-08T06:30', '2026-03-08T07:30'),
  ]);
  assert.deepEqual(windows('2026-03-08', 90, a, b), []);
  assert.deepEqual(windows('2026-03-08', 15, h(a.zone, 64, '02:00', '02:45'), b), []);
});
test('two repeated wall-clock intervals remain separate, with distinct offsets for each offer', () => {
  const a = h('America/New_York', 64, '01:15', '01:45'),
    b = h('UTC', 64, '04:00', '09:00'),
    out = windows('2026-11-01', 30, a, b);
  assert.deepEqual(out, [
    span('2026-11-01T05:15', '2026-11-01T05:45'),
    span('2026-11-01T06:15', '2026-11-01T06:45'),
  ]);
  assert.match(face(out[0].start, a.zone), /01:15.*UTC−04:00/);
  assert.match(face(out[1].start, a.zone), /01:15.*UTC−05:00/);
  assert.deepEqual(windows('2026-11-01', 60, a, b), []);
});
test('a nearly identical clock face across the date line belongs to different starting weekdays', () => {
  const a = h('Pacific/Kiritimati', 2, '00:00', '01:00'),
    b = h('Pacific/Honolulu', 1, '00:00', '00:45');
  assert.deepEqual(windows('2030-01-08', 45, a, b), [
    span('2030-01-07T10:00', '2030-01-07T10:45'),
  ]);
  assert.deepEqual(windows('2030-01-08', 45, a, { ...b, days: 2 }), []);
});
test('Kathmandu real quarter-hour offset intersects an India half-hour zone with no on-the-hour rounding', () => {
  const a = h('Asia/Kathmandu', 1, '18:15', '19:00'),
    b = h('Asia/Kolkata', 1, '18:00', '19:00');
  assert.deepEqual(windows('2030-01-07', 45, a, b), [
    span('2030-01-07T12:30', '2030-01-07T13:15'),
  ]);
});
