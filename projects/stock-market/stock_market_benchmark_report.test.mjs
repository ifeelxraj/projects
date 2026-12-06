import test from 'node:test';
import assert from 'node:assert/strict';
import { deskReport } from './stock_market_benchmark_report.mjs';
import { runBenchmark } from './stock_market_benchmark.mjs';
test('the benchmark ledger, plot and half-volume witness cover exactly the requested closes', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 94, length: 90 },
    r = deskReport(i, runBenchmark(i));
  assert.equal(r.metrics[0][1], '₹1,332.29');
  assert.equal(r.chart.labels[0], '10:49');
  assert.equal(r.chart.labels.at(-1), '12:18');
  assert.equal(r.table.rows.length, i.length);
  assert.equal(r.table.rows.at(-1)[3], 687197);
  assert.equal(r.metrics[2][1], '11:37');
  assert.equal(r.chart.series.length, 3);
});
