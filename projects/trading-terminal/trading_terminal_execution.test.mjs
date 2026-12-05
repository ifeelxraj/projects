import test from 'node:test';
import assert from 'node:assert/strict';
import { clipPlan, runExecution } from './trading_terminal_execution.mjs';
const i = { symbol: 'VYRA', side: 'buy', session: 'desk', qty: 1200, clips: 5 };
test('odd lots are front-loaded, zero-share children never trade and each clip has a fresh book', () => {
  assert.deepEqual(clipPlan(11, 4), [
    { offset: 0, qty: 3 },
    { offset: 4, qty: 3 },
    { offset: 8, qty: 3 },
    { offset: 12, qty: 2 },
  ]);
  assert.deepEqual(clipPlan(1, 6), [{ offset: 0, qty: 1 }]);
  const r = runExecution(i);
  assert.ok(r.scores.blockFilled < i.qty);
  assert.equal(r.scores.pacedFilled, i.qty);
  assert.equal(r.block.trace.length, 13);
  for (const s of [r.block, r.paced]) {
    assert.equal(
      s.trace.reduce((v, c) => v + c.sent, 0),
      i.qty,
    );
    assert.equal(
      s.fills.reduce((v, f) => v + f.qty, 0),
      s.final.filled,
    );
    assert.equal(
      s.final.total,
      s.final.timing + s.final.crossing + s.final.fees + s.final.opportunity,
    );
  }
});
test('a one-share target is filled at arrival under either rule, with no retries, no imaginary fees or account funding', () => {
  const r = runExecution({ ...i, side: 'sell', qty: 1 });
  assert.deepEqual(r.block, r.paced);
  assert.equal(r.block.final.fees, 10);
  for (const x of [
    { clips: 1 },
    { qty: 2401 },
    { session: 'live' },
    { symbol: 'FAKE' },
    { side: 'short' },
  ])
    assert.throws(() => runExecution({ ...i, ...x }));
});
