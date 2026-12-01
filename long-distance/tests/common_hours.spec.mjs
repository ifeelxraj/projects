import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hours,
  quarter,
  clock,
  windows,
  pack,
  unpack,
} from '../common-hours/common_hours_windows.mjs';
const h = (z, mask, a, b) => hours(z, mask, quarter(a), quarter(b));
const iso = (r) =>
  r.map(({ start, end }) => [new Date(start).toISOString(), new Date(end).toISOString()]);
test('two weekly panels yield only complete calls, including the previous local weekday at midnight', () => {
  const a = h('UTC', 1, '23:30', '00:45'),
    b = h('Asia/Kolkata', 2, '05:15', '06:30');
  assert.deepEqual(iso(windows('2030-01-07', 60, a, b)), [
    ['2030-01-07T23:45:00.000Z', '2030-01-08T00:45:00.000Z'],
  ]);
  assert.deepEqual(windows('2030-01-07', 90, a, b), []);
  assert.deepEqual(windows('2030-01-07', 60, a, b, Date.parse('2030-01-07T23:45:01Z')), []);
});
test('hours postcard accepts only bounded valid fields and does not include unrelated settings', () => {
  const a = h('Asia/Kathmandu', 65, '21:15', '01:45');
  assert.deepEqual(unpack(pack({ ...a, privateNote: 'not on card' })), a);
  assert.equal(clock(quarter('23:45')), '23:45');
  for (const c of [
    'h1.0.1.2.UTC',
    'h1.1.96.0.UTC',
    'h1.8.2.2.UTC',
    'h1.3.1.2.Not/APlace',
    'h1.1.2.4.UTC.more',
  ])
    assert.throws(() => unpack(c));
  for (const c of ['12:47', '13:90', '24:00']) assert.throws(() => quarter(c));
  assert.throws(() => windows('2099-12-26', 15, a, a));
});
