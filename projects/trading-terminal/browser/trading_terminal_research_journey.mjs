import assert from 'node:assert/strict';
import { walkStudies } from './trading_terminal_study_walk.mjs';
const cases = [
  {
    slug: 'finance',
    id: 'G-0004',
    expect: '₹4,200.00',
    witness: 'Skipped deposit',
    row: '6',
    cells: [
      [2, '₹0.00'],
      [3, '₹24,000.00'],
    ],
    key: 'pause',
    value: 'none',
    select: true,
    checkEdited: (s) => assert.equal(s.required, 350000),
  },
  {
    slug: 'stock-market',
    id: 'R-0053',
    expect: '₹3.86',
    witness: 'Tail boundary',
    row: '11:20',
    cells: [
      [4, '₹3.65'],
      [5, '40%'],
    ],
    key: 'tail',
    value: '25',
    checkEdited: (s) => assert.equal(s.included, 12),
  },
  {
    slug: 'trading-terminal',
    id: 'X-0016',
    expect: '660 / 950',
    witness: 'Insufficient depth',
    row: '09:28',
    cells: [
      [3, '635'],
      [5, 'Unavailable'],
      [6, '₹141.00'],
    ],
    chart: [
      ['Home', /09:28 · Full exit P&L unavailable/],
      ['ArrowRight', /09:29 · Full exit P&L ₹437\.25/],
    ],
    key: 'qty',
    value: '25',
    checkEdited: (s) => {
      assert.equal(s.bought, 25);
      assert.equal(s.fullWindows, 30);
    },
  },
  {
    slug: 'free-demo-account',
    id: 'L-0129',
    expect: '₹16.15',
    witness: 'Reconcile totals',
    row: '10:34',
    cells: [
      [5, '-₹15.50'],
      [6, '₹31.65'],
      [7, '₹9.20'],
      [8, '₹6.95'],
      [11, '₹16.15'],
    ],
    key: 'schedule',
    value: 'flat',
    select: true,
    checkEdited: (s) => {
      assert.equal(s.units, 0);
      for (const k of ['fifoReal', 'lifoReal', 'poolReal']) assert.equal(s[k], s.net);
    },
  },
];
await walkStudies('research', cases, async (p, base) => {
  await p.goto(base + '/labs/?case=X-0136');
  await p.locator('#metrics').filter({ hasText: '0 / 30' }).waitFor();
  assert.ok(!(await p.getByRole('button', { name: 'Best complete exit' }).count()));
  assert.deepEqual(
    await p.locator('#ledger tbody td:nth-child(6)').allTextContents(),
    Array(30).fill('Unavailable'),
  );
  await p.locator('#curve').press('End');
  assert.match(
    await p.locator('#reading').innerText(),
    /^10:30 · Full exit P&L unavailable/,
  );
});
