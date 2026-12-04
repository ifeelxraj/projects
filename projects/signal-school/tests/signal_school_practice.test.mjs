import test from 'node:test';
import assert from 'node:assert/strict';
import { exercise } from '../signal_school_practice.mjs';
test('the five-case route is distinct, wraps and records first submissions only', () => {
  const rows = Array.from({ length: 128 }, (_, i) => ({ id: 'id' + i }));
  const e = exercise(rows, 128);
  assert.equal(new Set(e.ids).size, 5);
  assert.throws(() => e.next());
  for (const id of e.ids) {
    assert.ok(e.record({ id, missed: [], extra: ['a'] }));
    assert.equal(e.record({ id, missed: [], extra: [] }), false);
    e.next();
  }
  assert.deepEqual(e.report(), {
    at: 4,
    finished: true,
    reviewed: 5,
    exact: 0,
    missed: 0,
    extra: 5,
  });
});
