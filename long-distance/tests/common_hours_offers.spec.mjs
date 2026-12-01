import test from 'node:test';
import assert from 'node:assert/strict';
import { starts } from '../common-hours/common_hours_offers.mjs';
import { TICK, lengths } from '../common-hours/common_hours_windows.mjs';
test('early, middle and late are distinct, quarter-aligned and fit the whole requested duration', () => {
  for (const minutes of lengths)
    for (let extra = 0; extra < 64; extra++) {
      const r = { start: 10 * TICK, end: 10 * TICK + minutes * 60000 + extra * TICK },
        out = starts(r, minutes).map((o) => o.start);
      assert.equal(out[0], r.start);
      assert.equal(out.at(-1) + minutes * 60000, r.end);
      assert.deepEqual(
        out,
        [...new Set(out)].sort((a, b) => a - b),
      );
      assert.equal(out.length, Math.min(extra + 1, 3));
      for (const t of out) assert.equal(t % TICK, 0);
    }
  assert.throws(() => starts({ start: 0, end: TICK }, 30));
});
