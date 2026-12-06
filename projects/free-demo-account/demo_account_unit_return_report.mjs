import { time, START } from '../stock-market/stock_market_tape.mjs';
import { fundCapital, fundWindow } from './demo_account_unit_return.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100),
  pct = (b) => (b > 0 ? '+' : '') + (b / 100).toFixed(2) + '%';
export function deskReport(i, { rows, scores: s }) {
  return {
    headline: `${i.symbol} · cash-flow-adjusted return`,
    metrics: [
      ['End fund value', money(s.end), `${money(s.pnl)} investment gain/loss`],
      ['Naive wealth change', pct(s.naive), 'Includes the external cash flow'],
      ['Time-weighted return', pct(s.twr), 'Two sub-period gross returns chained'],
      ['Modified Dietz', pct(s.dietz), 'Net gain ÷ time-weighted capital'],
    ],
    witnesses: [
      { name: 'External cash flow', row: i.at },
      { name: 'Final valuation', row: fundWindow },
    ],
    chart: {
      unit: 'bps',
      labels: rows.map((r) => time(START + r.k)),
      series: [
        { name: 'Naive wealth change', values: rows.map((r) => r.naive) },
        { name: 'Time-weighted', values: rows.map((r) => r.twr) },
        { name: 'Modified Dietz', values: rows.map((r) => r.dietz) },
      ],
    },
    table: {
      headers: [
        'Time · IST',
        'Share close',
        'Pre-flow NAV',
        'External flow',
        'Post-flow NAV',
        'Shares',
        'Idle cash',
        'Net gain',
        'TWR',
        'Dietz',
      ],
      rows: rows.map((r) => [
        time(START + r.k),
        money(r.price),
        money(r.before),
        money(r.flow),
        money(r.nav),
        r.shares,
        money(r.cash),
        money(r.pnl),
        pct(r.twr),
        pct(r.dietz),
      ]),
    },
    notes: [
      `Start at ${time(START)} with ${money(fundCapital)}. Buy whole shares at the close and keep cash left over. At ${time(START + i.at)}, mark equity before applying ${money(i.flow * 100)}; adjust whole shares at the same mark. No fees, taxes or interest.`,
      `The time-weighted return multiplies pre-flow / opening value by ending / post-flow value, then subtracts one. A deposit is not a gain. Negative flows withdraw money, not returns.`,
      `Modified Dietz uses the net investment gain and weights the flow by its remaining share of the ${fundWindow}-minute window. Ending shares are marked, not sold. These path returns are not annualised forecasts or the return of your actual demo account.`,
    ],
    scores: s,
  };
}
