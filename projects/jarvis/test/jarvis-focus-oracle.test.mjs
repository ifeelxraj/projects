import assert from 'node:assert/strict';
import test from 'node:test';
import { exhaustive, record } from '../lab/jarvis-focus-oracle.mjs';
import { COUNT, packs, START } from '../lab/jarvis-focus-cases.mjs';
const task = (id, m, due) => ({
  id,
  title: String(id),
  minutes: m,
  priority: 'normal',
  due: due === null ? null : START + due * 60000,
  done: false,
});
test('optimal sets are distinct subsets, not all the orders that execute the same set', () => {
  const ts = [task(3, 5, null), task(1, 5, null), task(2, 5, null)];
  assert.deepEqual(exhaustive(ts, 10, START), {
    ids: [1, 2],
    used: 10,
    points: 6,
    optima: 3,
    feasible: 7,
  });
  assert.deepEqual(exhaustive([task(1, 6, 5)], 90, START), {
    ids: [],
    used: 0,
    points: 0,
    optima: 1,
    feasible: 1,
  });
});
test('each workload reproduces edge ordinals with both algorithms', () => {
  for (const p of packs)
    for (const n of [1, 126, 127, COUNT]) {
      const c = record(p, n);
      assert.ok(c.expected.optima <= c.expected.feasible);
      assert.equal(c.expected.ids.length, new Set(c.expected.ids).size);
    }
});
