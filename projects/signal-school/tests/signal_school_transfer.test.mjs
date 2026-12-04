import test from 'node:test';
import assert from 'node:assert/strict';
import { transfer } from '../signal_school_transfer.mjs';
test('a stricter brief can flip the same immutable reading at its boundary', () => {
  const a = { id: 'a', limits: [40] },
    b = { id: 'b', limits: [35] },
    s = {
      c: { rules: [{ id: 'q', op: 'max', side: 'max' }], missions: [a, b] },
      m: a,
      row: { x: [[20, 40]] },
    };
  const q = transfer(s, 'b');
  assert.ok(q.rows[0].changed && q.rows[0].old.ok && !q.rows[0].next.ok);
  assert.deepEqual(s.m.limits, [40]);
  assert.throws(() => transfer(s, 'foreign'));
});
