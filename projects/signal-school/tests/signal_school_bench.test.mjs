import test from 'node:test';
import assert from 'node:assert/strict';
import { revise } from '../signal_school_bench.mjs';
test('trial evidence is isolated from the reference, measured on raw counts and guarded against impossible inputs', () => {
  const st = {
    c: { rules: [{ id: 'coverage', op: 'pct', side: 'min' }] },
    m: { limits: [95] },
    row: { x: [[18, 20]] },
  };
  assert.ok(revise(st, 0, [19, 20]).report[0].ok);
  assert.deepEqual(st.row.x, [[18, 20]]);
  assert.throws(() => revise(st, 0, [21, 20]));
  assert.throws(() => revise(st, 9, [1, 2]));
});
