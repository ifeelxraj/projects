import test from 'node:test';
import assert from 'node:assert/strict';
import { deskReport } from './stock_market_tail_risk_report.mjs';
import { runTail } from './stock_market_tail_risk.mjs';
test('tail report points to a fractional boundary observation rather than rounding it up to a full window', () => {
  const i = { symbol: 'VYRA', scene: 'rotation', start: 94, lag: 5, tail: 5 },
    r = deskReport(i, runTail(i));
  assert.equal(r.metrics[0][1], '₹3.86');
  assert.equal(r.metrics[1][1], '₹3.65');
  const row = r.table.rows[r.witnesses[1].row];
  assert.equal(row[0], '11:20');
  assert.equal(row.at(-1), '40%');
  assert.equal(r.table.rows.length, 48);
});
