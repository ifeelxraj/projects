import test from 'node:test';
import assert from 'node:assert/strict';
import { deskReport } from './trading_terminal_exit_depth_report.mjs';
import { runExitDepth } from './trading_terminal_exit_depth.mjs';
test('mark can be positive while the first liquidation is unavailable, not a zero loss', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 12, qty: 950 },
    r = deskReport(i, runExitDepth(i));
  assert.equal(r.metrics[0][1], '660 / 950');
  assert.equal(r.metrics[2][1], '09:29');
  assert.match(r.metrics[2][2], /09:28/);
  const k = r.witnesses.find((w) => w.name === 'Insufficient depth').row;
  assert.equal(r.chart.series[0].values[k], null);
  assert.equal(r.table.rows[k][5], 'Unavailable');
  assert.equal(r.table.rows[k][6], '₹141.00');
});
test('no sufficiently deep exit yields neither an invented timestamp nor a numeric best sale', () => {
  const i = { symbol: 'VYRA', scene: 'range', start: 45, qty: 950 },
    r = deskReport(i, runExitDepth(i));
  assert.equal(r.metrics[3][1], 'Unavailable');
  assert.equal(r.scores.bestAt, null);
  assert.ok(r.chart.series[0].values.every((v) => v === null));
});
