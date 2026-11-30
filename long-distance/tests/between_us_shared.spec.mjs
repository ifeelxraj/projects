import test from 'node:test';
import assert from 'node:assert/strict';
import { bounded } from '../shared/between_us_dom.mjs';
import { dayNumber, isoDay, localToday } from '../shared/between_us_dates.mjs';
import { daysApart, shiftDays } from '../shared/between_us_dates.mjs';
import { monthStart, monthCells } from '../shared/between_us_dates.mjs';
import { shelf } from '../shared/between_us_store.mjs';
import { fragmentLink, fragmentValue } from '../shared/between_us_share.mjs';
import { byCategory } from '../shared/between_us_spaces.mjs';
import { encodeCard, decodeCard } from '../shared/between_us_exchange.mjs';
import { readJson } from '../shared/between_us_files.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import { records, identity } from '../shared/between_us_records.mjs';
import { envelope, unpack } from '../shared/between_us_backup.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import { keepsakesDemo } from '../examples/between_us_keepsakes_demo.mjs';

test('user text is trimmed and excessive input is rejected, not silently cut', () => {
  assert.equal(bounded('  dear  ', 4), 'dear');
  assert.throws(() => bounded('dearest', 4));
  assert.throws(() => bounded(null, 4));
});

test('calendar days round-trip without silently rolling invalid dates', () => {
  assert.equal(isoDay(dayNumber('2024-02-29')), '2024-02-29');
  assert.throws(() => dayNumber('2025-02-29'));
  assert.throws(() => dayNumber('June 1'));
  assert.equal(localToday(new Date(2025, 0, 2, 23, 59)), '2025-01-02');
});

test('countdowns and offsets cross leap days and daylight saving transitions', () => {
  assert.equal(daysApart('2024-02-28', '2024-03-01'), 2);
  assert.equal(shiftDays('2026-03-08', -1), '2026-03-07');
  assert.equal(shiftDays('2026-12-31', 1), '2027-01-01');
});

test('month grid starts on Monday and preserves leap February', () => {
  const cells = monthCells('2024-02-14');
  assert.equal(cells.indexOf('2024-02-01'), 3);
  assert.equal(cells.at(-1), '2024-02-29');
  assert.equal(monthStart('2024-12-30', 1), '2025-01-01');
});

test('device shelves isolate keys and refuse corrupted records', () => {
  const m = new Map(),
    s = {
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => m.set(k, v),
      removeItem: (k) => m.delete(k),
    };
  const a = shelf(s, 'test', (v) => v);
  assert.equal(a.read(3), 3);
  a.write(4);
  assert.equal(a.read(3), 4);
  m.set([...m.keys()][0], 'bad');
  assert.throws(() => a.read(3));
  assert.equal([...m.values()][0], 'bad');
  a.clear();
  assert.equal(m.size, 0);
});

test('invite data is carried in a fragment, never query parameters', () => {
  const u = new URL(fragmentLink('https://example.org/app/?old=1#prior', 'note', '♥ & ='));
  assert.equal(u.search, '');
  assert.equal(fragmentValue(u.hash, 'note'), '♥ & =');
});

test('home discovery filters never mutate project order', () => {
  const list = [{ category: 'Care' }, { category: 'Play' }];
  assert.deepEqual(byCategory(list, 'Play'), [list[1]]);
  assert.equal(byCategory(list, 'All spaces'), list);
});

test('portable postcards preserve Unicode and reject partial envelopes', () => {
  const card = { note: 'To the moon 🌙' };
  assert.deepEqual(decodeCard(encodeCard(card)), card);
  assert.throws(() => decodeCard('%'));
  assert.throws(() => encodeCard('x'.repeat(5000)));
});

test('backup size is checked before reading contents', async () => {
  await assert.rejects(
    readJson(
      {
        size: 5,
        text() {
          throw Error('unexpected read');
        },
      },
      4,
    ),
    /smaller/,
  );
  assert.deepEqual(await readJson(new Blob(['{"v":1}']), 32), { v: 1 });
});

test('notebook updates use current device data and a failing update cannot erase it', () => {
  let raw = null;
  const storage = () => ({
      getItem: () => raw,
      setItem: (k, v) => {
        raw = v;
      },
    }),
    n = notebook(
      'demo',
      (v) => {
        if (v < 0) throw Error('invalid');
        return v;
      },
      () => 0,
      storage,
    );
  n.update((v) => v + 1);
  n.update((v) => v + 3);
  assert.throws(() => n.update(() => -1));
  assert.equal(n.read(), 4);
});

test('notebook imports reject duplicate keys, over-cap arrays and invalid identities', () => {
  const validate = (v) => ({ id: identity(v.id) });
  assert.throws(() => records([{ id: 'x' }, { id: 'x' }], validate));
  assert.throws(() => records([{ id: 'x' }], validate, 0));
  assert.throws(() => identity({}));
  assert.deepEqual(records([{ id: 'x', extra: true }], validate), [{ id: 'x' }]);
});

test('restoring a backup cannot mistake a love letter file for a journal', () => {
  const b = envelope('letters', [1]);
  assert.throws(() => unpack(b, 'diary', (v) => v));
  assert.deepEqual(
    unpack(b, 'letters', (v) => v),
    [1],
  );
  assert.throws(() => unpack({ ...b, version: 0 }, 'letters', (v) => v));
});

test('notebook identifiers have a strong-random fallback where randomUUID is unavailable', () => {
  const id = uniqueId({ getRandomValues: (b) => b.fill(235) });
  assert.equal(id, 'eb'.repeat(16));
  assert.equal(identity(id), id);
});
test('blocked reads and erasures produce actionable errors without an implied success', () => {
  const blocked = () => {
      throw Error('blocked');
    },
    s = shelf({ getItem: blocked, removeItem: blocked }, 'sample', (v) => v);
  assert.throws(() => s.read([]), /blocking device storage/);
  assert.throws(() => s.clear(), /did not allow erasing/);
});
test('the synthetic keepsake walkthrough demonstrates five spaces without persistence', () => {
  const lines = keepsakesDemo();
  assert.equal(lines.length, 5);
  assert.ok(lines.includes('Anniversary: 3 days away'));
  assert.match(lines.at(-1), /2030-06-02T01:30/);
});
test('four-digit calendar endpoints render and never wrap into signed extended years', () => {
  assert.equal(monthCells('9999-12-31').at(-1), '9999-12-31');
  assert.equal(monthCells('0001-01-01')[0], '0001-01-01');
  assert.throws(() => shiftDays('9999-12-31', 1));
  assert.throws(() => monthStart('0001-01-01', -1));
});
