import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastCase } from '../signal_school_counter.mjs';
test('a what-if replaces one observation rather than moving the goalposts', () => {
  const s = {
    c: { rules: [{ id: 'gap', op: 'max', side: 'max' }] },
    m: { limits: [5] },
    row: { x: [[5, 3]], swap: [0, [4, 6]] },
  };
  assert.equal(contrastCase(s).direction, 'hold');
  assert.deepEqual(s.row.x, [[5, 3]]);
  s.row.swap = [0, [2, 3]];
  assert.throws(() => contrastCase(s));
});
