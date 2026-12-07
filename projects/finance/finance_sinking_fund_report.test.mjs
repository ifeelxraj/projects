import test from 'node:test';
import assert from 'node:assert/strict';
import { runSinking } from './finance_sinking_fund.mjs';
import { deskReport } from './finance_sinking_fund_report.mjs';
test('goal bench exposes both the last skipped deposit and the cost of rounding the monthly amount down', () => {
  const i = { goal: 'kit', months: 6, rate: 0, pause: 'last' },
    r = deskReport(i, runSinking(i));
  assert.equal(r.metrics[0][1], '₹4,200.00');
  assert.equal(r.metrics[2][1], '₹0.05');
  assert.deepEqual(r.table.rows[r.witnesses[0].row].slice(0, 3), [6, '₹0.00', '₹0.00']);
  assert.equal(r.chart.series[0].values.at(-1), 2400000);
});
