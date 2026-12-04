import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRepairs } from '../signal_school_repair.mjs';
test('a partial repair does not claim an all-clear and the original readings are immutable', () => {
  const st = {
    c: { rules: ['a', 'b'].map((id) => ({ id, op: 'sum', side: 'max' })) },
    m: { limits: [3, 3] },
    row: {
      x: [
        [2, 3],
        [2, 2],
      ],
      repairs: [
        [0, [1, 2]],
        [1, [2, 1]],
      ],
    },
  };
  assert.deepEqual(applyRepairs(st, ['a']).remaining, ['b']);
  assert.deepEqual(applyRepairs(st, ['a', 'b']).remaining, []);
  assert.deepEqual(st.row.x, [
    [2, 3],
    [2, 2],
  ]);
  assert.throws(() => applyRepairs(st, ['x']));
});
