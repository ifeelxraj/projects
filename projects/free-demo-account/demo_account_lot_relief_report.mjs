import { time } from '../stock-market/stock_market_tape.mjs';
import { FEE } from '../trading-terminal/trading_terminal_exchange.mjs';
import { programs } from './demo_account_lot_relief.mjs';
const moneyFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => moneyFormat.format(n / 100),
  policies = [
    ['fifo', 'Oldest first'],
    ['lifo', 'Newest first'],
    ['pool', 'Pooled cost'],
  ];
export function deskReport(i, { rows, scores: s }) {
  const e = rows.at(-1),
    sales = rows.filter((r) => r.change < 0);
  return {
    headline: `${i.symbol} · ${programs[i.schedule].label}`,
    metrics: [
      [
        'Net marked gain',
        money(s.net),
        `${s.units} shares remain · ${money(s.fees)} fees paid`,
      ],
      ...policies.map(([k, label]) => [
        `${label} · realised`,
        money(e.real[k]),
        `${money(e.open[k])} still open`,
      ]),
    ],
    witnesses: [
      { name: 'First disposal', row: sales[0].j },
      { name: 'Last disposal', row: sales.at(-1).j },
      { name: 'Reconcile totals', row: e.j },
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => time(i.start + r.j)),
      series: policies.map(([k, label]) => ({
        name: label + ' realised',
        values: rows.map((r) => r.real[k]),
      })),
    },
    table: {
      headers: [
        'Mark · IST',
        'Trade',
        'Close',
        'Shares held',
        'Cumulative cash flow',
        ...policies.flatMap(([, label]) => [label + ' realised', label + ' open']),
        'Net marked gain',
      ],
      rows: rows.map((r) => [
        time(i.start + r.j),
        r.change > 0 ? `Buy ${r.change}` : r.change < 0 ? `Sell ${-r.change}` : '—',
        money(r.px),
        r.units,
        money(r.cash),
        ...policies.flatMap(([k]) => [money(r.real[k]), money(r.open[k])]),
        money(r.net),
      ]),
    },
    notes: [
      `All three policies see exactly the same five hypothetical trades at fictional closes. Charge ${money(FEE)} per share on each side. Buy fees increase basis; sale fees reduce proceeds. Open shares are marked at the close, without subtracting a future sale fee.`,
      `Oldest first and newest first select acquisition lots. Pooled cost assigns the proportional basis to each disposal, rounding DOWN to one paisa and retaining the remainder until later sales.`,
      `For each policy at each mark: realised + open gain = cumulative net trade cash flow + closing value of shares. Different realised gains do not change the total. This is accounting arithmetic, not tax guidance or an edit to your paper account.`,
    ],
    scores: s,
  };
}
