import test from 'node:test';
import assert from 'node:assert/strict';
import {
  schedule,
  occurrences,
  nextEvening,
  clocks,
  windows,
  validate,
  MINUTE,
  idFor,
} from '../second-line/second_line_plan.mjs';
const id = 'sl-' + 'a1'.repeat(12);
const fixture = {
  local: '2030-01-08T23:45',
  home: 'Asia/Kolkata',
  minutes: 15,
  gap: 30,
  channel: 'saved-call',
};
test('one real appointment and a nonoverlapping retry have explicit dates on both clocks', () => {
  const p = schedule(fixture, id, 0),
    w = clocks(p, fixture.home, 'Pacific/Auckland');
  assert.equal(w[0].start, Date.parse('2030-01-08T18:15Z'));
  assert.equal(w[1].start - w[0].end, 30 * MINUTE);
  assert.equal(w[1].end - w[1].start, 15 * MINUTE);
  assert.deepEqual(
    w.map((x) => x.clocks.map((t) => t.day)),
    [
      ['2030-01-08', '2030-01-09'],
      ['2030-01-09', '2030-01-09'],
    ],
  );
  assert.doesNotMatch(JSON.stringify(p), /Kolkata|Auckland/);
  assert.match(idFor(), /^sl-[a-f0-9]{24}$/);
});
test('skipped minutes fail; doubled minutes require a specific offset and elapsed time is absolute', () => {
  const home = 'America/New_York';
  assert.throws(
    () => schedule({ ...fixture, home, local: '2026-03-08T02:30' }, id, 0),
    /skips/,
  );
  const local = '2026-11-01T01:45',
    two = occurrences(local, home);
  assert.equal(two.length, 2);
  assert.notEqual(two[0].label, two[1].label);
  assert.throws(() => schedule({ ...fixture, home, local }, id, 0), /twice/);
  const a = schedule({ ...fixture, home, local, occurrence: two[0].start }, id, 0),
    b = schedule({ ...fixture, home, local, occurrence: two[1].start }, id, 0);
  assert.equal(b.start - a.start, 60 * MINUTE);
  assert.equal(windows(a)[1].start, a.start + 45 * MINUTE);
});
test('cards stay within shared bounds and reject unexpected private content instead of stripping it', () => {
  const p = schedule(fixture, id, 0);
  assert.throws(() => schedule(fixture, id, p.start), /future/);
  for (const change of [
    { minutes: 14 },
    { gap: -1 },
    { channel: 'custom-number' },
    { contact: 'not-a-field' },
    { start: p.start + 1 },
    { start: Date.UTC(2099, 11, 31, 23, 59) },
    { id: 'bad' },
  ])
    assert.throws(() => validate({ ...p, ...change }));
  assert.throws(() => occurrences(fixture.local, 'Invalid/Zone'));
});

test('tomorrow is the next civil date near both New York clock changes, not 24 elapsed hours', () => {
  const z = 'America/New_York';
  assert.equal(nextEvening(Date.parse('2030-03-10T04:45Z'), z), '2030-03-10T19:30');
  assert.equal(nextEvening(Date.parse('2030-11-03T04:15Z'), z), '2030-11-04T19:30');
  const p = schedule(fixture, id, 0);
  assert.ok(clocks(p, 'Asia/Kolkata', 'UTC')[0].clocks[0].from.includes('Asia/Kolkata'));
});
