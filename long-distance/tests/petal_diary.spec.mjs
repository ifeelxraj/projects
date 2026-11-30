import test from 'node:test';
import assert from 'node:assert/strict';
import { entry, diary, saveDay } from '../petal-diary/petal_diary_model.mjs';
import { starts } from '../petal-diary/petal_diary_model.mjs';
import { intervals, typical } from '../petal-diary/petal_diary_patterns.mjs';
import { estimate } from '../petal-diary/petal_diary_patterns.mjs';
import { checkedSave, removeDay } from '../petal-diary/petal_diary_model.mjs';
import { browse } from '../petal-diary/petal_diary_model.mjs';
import { monthSummary } from '../petal-diary/petal_diary_patterns.mjs';
import { supportRequest } from '../petal-diary/petal_diary_support.mjs';

const day = (date, extra = {}) => ({ date, flow: 'not logged', note: '', ...extra });
test('private entries are keyed by real civil dates; a new version replaces that day', () => {
  let list = saveDay([], day('2026-11-02', { note: 'tea' }));
  list = saveDay(list, day('2026-11-01', { flow: 'light' }));
  list = saveDay(list, day('2026-11-02', { note: 'rest' }));
  assert.deepEqual(
    list.map((v) => v.date),
    ['2026-11-01', '2026-11-02'],
  );
  assert.equal(list[1].note, 'rest');
  assert.throws(() => entry(day('2026-02-31')));
  assert.throws(() => entry(day('2026-11-01', { flow: '???' })));
});

test('a mood can be recorded with or without a flow observation', () => {
  assert.equal(entry(day('2026-11-01', { mood: 'tender' })).mood, 'tender');
  assert.equal(entry(day('2026-11-01')).mood, 'not logged');
  assert.throws(() => entry(day('2026-11-01', { mood: 42 })));
});

test('care tags preserve chosen order without duplicates or unknown labels', () => {
  const v = entry(day('2026-11-01', { care: ['rest', 'a call', 'rest'] }));
  assert.deepEqual(v.care, ['rest', 'a call']);
  assert.throws(() => entry({ ...v, care: ['invented'] }));
});

test('only explicitly marked starts count, not every logged bleeding day', () => {
  const a = diary([
    day('2026-10-01', { start: true }),
    day('2026-10-02', { flow: 'heavy' }),
  ]);
  assert.deepEqual(starts(a), ['2026-10-01']);
  assert.throws(() => entry({ ...a[0], start: 'true' }));
});

const sample = ['2026-01-01', '2026-01-29', '2026-02-28'].map((d) =>
  day(d, { start: true }),
);
test('observed cycle intervals use adjacent marked starts, not unlogged days', () => {
  assert.deepEqual(
    intervals(sample).map((i) => i.days),
    [28, 30],
  );
  assert.equal(typical(sample), 29);
  assert.equal(typical(sample.slice(1)), null);
});

test('an optional estimate ignores future starts and never rolls an old date forward', () => {
  assert.equal(estimate(sample, '2026-01-05'), null);
  assert.deepEqual(estimate(sample, '2026-03-01'), {
    date: '2026-03-29',
    interval: 29,
    past: false,
  });
  assert.ok(estimate(sample, '2026-06-01').past);
});

test('an accidental empty save cannot erase a private record', () => {
  const list = [entry(day('2026-01-01', { note: 'hello' }))];
  assert.throws(() => checkedSave(list, day('2026-01-01')));
  assert.equal(list[0].note, 'hello');
  assert.deepEqual(removeDay(list, '2026-01-01'), []);
});

test('diary history combines mood, flow and private text search', () => {
  const list = diary([
    day('2026-01-01', { flow: 'light', care: ['warm drink'] }),
    day('2026-01-03', { note: 'Warm socks', mood: 'soft' }),
  ]);
  assert.deepEqual(
    browse(list, { query: 'WARM', mood: 'soft' }).map((e) => e.date),
    ['2026-01-03'],
  );
  assert.equal(browse(list, { query: 'warm', flow: 'light' }).length, 1);
  assert.equal(list[0].date, '2026-01-01');
});

test('monthly totals count recorded observations only, keeping spotting separate', () => {
  const list = diary([
    day('2026-01-31', { flow: 'heavy', start: true }),
    day('2026-02-01', { flow: 'spotting', note: 'tea' }),
    day('2026-02-02', { flow: 'light' }),
  ]);
  assert.deepEqual(monthSummary(list, '2026-02'), {
    days: 2,
    flowDays: 1,
    notes: 1,
    starts: 0,
  });
});

test('a support request is derived only from a selected phrase, never diary contents', () => {
  assert.match(supportRequest('a call'), /love a call/);
  assert.throws(() => supportRequest('my raw secret'));
});
