import test from 'node:test';
import assert from 'node:assert/strict';
import { runLotRelief } from './demo_account_lot_relief.mjs';
import { deskReport } from './demo_account_lot_relief_report.mjs';
const i = { symbol: 'VYRA', scene: 'range', start: 45, schedule: 'trim' };
test('one positive marked gain reconciles to three different realised and open splits', () => {
  const r = deskReport(i, runLotRelief(i));
  assert.deepEqual(
    r.metrics.map((m) => m[1]),
    ['₹16.15', '-₹15.50', '₹9.20', '-₹3.90'],
  );
  const last = r.table.rows[r.witnesses.find((w) => w.name === 'Reconcile totals').row];
  assert.deepEqual(last.slice(5), [
    '-₹15.50',
    '₹31.65',
    '₹9.20',
    '₹6.95',
    '-₹3.90',
    '₹20.05',
    '₹16.15',
  ]);
  assert.equal(last[0], '10:34');
  assert.deepEqual(
    r.witnesses.slice(0, 2).map((w) => r.table.rows[w.row][1]),
    ['Sell 4', 'Sell 6'],
  );
});
test('the end-flat schedule converges on one realised gain with no open component', () => {
  const x = { ...i, schedule: 'flat' },
    r = deskReport(x, runLotRelief(x));
  assert.ok(
    r.metrics
      .slice(1)
      .every((m) => m[1] === r.metrics[0][1] && m[2] === '₹0.00 still open'),
  );
});
