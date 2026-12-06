import test from 'node:test';
import assert from 'node:assert/strict';
import { runUnitReturn } from './demo_account_unit_return.mjs';
import { deskReport } from './demo_account_unit_return_report.mjs';
test('a positive external deposit can hide a negative investment return; report shows the exact flow row and both valuations', () => {
  const i = { symbol: 'VYRA', scene: 'rebound', flow: 5000, at: 5 },
    r = deskReport(i, runUnitReturn(i));
  assert.equal(r.metrics[0][1], '₹1,03,951.60');
  assert.equal(r.metrics[1][1], '+3.95%');
  assert.equal(r.metrics[2][1], '-1.02%');
  assert.equal(r.metrics[3][1], '-1.00%');
  const row = r.table.rows[r.witnesses[0].row];
  assert.deepEqual(row.slice(2, 5), ['₹99,632.00', '₹5,000.00', '₹1,04,632.00']);
  assert.equal(row[0], '10:54');
  assert.equal(r.chart.unit, 'bps');
});
