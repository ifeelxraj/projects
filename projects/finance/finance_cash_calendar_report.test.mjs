import test from 'node:test';
import assert from 'node:assert/strict';
import { runCalendar } from './finance_cash_calendar.mjs';
import { deskReport } from './finance_cash_calendar_report.mjs';
test('payroll report shows the funding gap, not a negative starting balance or a nonexistent payday', () => {
  const i = { plan: 'apprentice', weekday: 5, delay: 0, due: 2, bill: 4800 },
    m = runCalendar(i),
    r = deskReport(i, m);
  assert.equal(r.chart.labels.length, 28);
  assert.equal(r.table.rows[1][0], '2 Sun');
  assert.equal(r.chart.series[0].values[1], -974000);
  assert.equal(r.metrics[1][1], '₹9,740.00');
  assert.ok(r.notes[0].endsWith('3 and 17.'));
});
