import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmarkBars, runBenchmark } from './stock_market_benchmark.mjs';
test('volume and equal-time averages use different denominators; compare to the exact rather than rounded weighted price', () => {
  const x = benchmarkBars([
    { t: 12, c: 10000, v: 1 },
    { t: 13, c: 10001, v: 100 },
  ]);
  assert.equal(x.rows[1].close, x.rows[1].weighted);
  assert.equal(x.rows[1].relation, 1);
  assert.equal(x.scores.above, 1);
  assert.equal(x.scores.halfAt, 13);
  const y = benchmarkBars([
    { t: 1, c: 100, v: 100 },
    { t: 2, c: 170, v: 1 },
    { t: 3, c: 180, v: 1 },
  ]);
  assert.equal(y.scores.weighted, 101);
  assert.equal(y.scores.equal, 150);
  assert.equal(y.scores.halfAt, 1);
});
test('first half-volume and first busiest ties are stable; no future observations enter the window', () => {
  const q = benchmarkBars([
    { t: 10, c: 251, v: 11 },
    { t: 11, c: 250, v: 11 },
  ]);
  assert.equal(q.scores.halfAt, 10);
  assert.equal(q.scores.peakAt, 10);
  assert.equal(q.scores.weighted, 251);
  assert.throws(() => benchmarkBars([{ t: 1, c: 10, v: 0 }]));
  const i = { symbol: 'VYRA', scene: 'range', start: 285, length: 90 };
  assert.equal(runBenchmark(i).rows.at(-1).t, 374);
  for (const f of [{ start: 286 }, { length: 0 }, { scene: 'real' }])
    assert.throws(() => runBenchmark({ ...i, ...f }));
});
