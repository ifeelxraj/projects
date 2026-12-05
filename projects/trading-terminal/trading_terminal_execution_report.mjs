import { time } from '../stock-market/stock_market_tape.mjs';
import { executionHorizon } from './trading_terminal_execution.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100);
export function executionReport(i, { block, paced, session, scores }) {
  const a = block.final,
    b = paced.final,
    first = block.trace[0].close,
    end = block.final.close;
  return {
    headline: `${i.symbol} · ${i.side === 'buy' ? 'Buy' : 'Sell'} ${i.qty} shares`,
    metrics: [
      ['Block shortfall', money(a.total), `${a.filled}/${i.qty} shares filled`],
      ['Paced shortfall', money(b.total), `${b.filled}/${i.qty} shares filled`],
      ['Paced minus block', money(b.total - a.total), 'Negative favours paced execution'],
      ['Unfilled shares', `${a.open} / ${b.open}`, 'Block / paced; marked, not filled'],
    ],
    chart: {
      unit: 'paise',
      labels: block.trace.map((r) => time(r.t)),
      series: [
        { name: 'Block shortfall', values: block.trace.map((r) => r.total) },
        { name: 'Paced shortfall', values: paced.trace.map((r) => r.total) },
      ],
    },
    table: {
      headers: [
        'Time · IST',
        'Close',
        'Block sent',
        'Block taken',
        'Block shortfall',
        'Paced sent',
        'Paced taken',
        'Paced shortfall',
      ],
      rows: block.trace.map((r, k) => {
        const p = paced.trace[k];
        return [
          time(r.t),
          money(r.close),
          r.sent,
          r.taken,
          money(r.total),
          p.sent,
          p.taken,
          money(p.total),
        ];
      }),
    },
    components: {
      headers: ['Cost component', 'Block', 'Paced'],
      rows: [
        ['Timing on filled shares', 'timing'],
        ['Crossing visible depth', 'crossing'],
        ['Execution fees', 'fees'],
        ['Unfilled opportunity', 'opportunity'],
        ['Total implementation shortfall', 'total'],
      ].map(([label, key]) => [label, money(a[key]), money(b[key])]),
    },
    notes: [
      `${session.label}. Both paths start with the same intended ${i.side} and arrival benchmark ${money(first)} at ${time(session.start)} IST. The block is sent immediately; ${i.clips} planned child tickets span ${executionHorizon} minutes, with extra single shares assigned to the earliest clips. Zero-sized children are skipped.`,
      `Each ticket consumes the five visible levels of its own independent book snapshot; missed shares are not retried. The fee is ${money(FEE)} per executed share only. Assume enough cash or owned stock. No live account, short selling, price impact or order placement.`,
      `While the schedule is running, mark every still-unexecuted share at the current close. At ${time(a.t)}, mark the residual at ${money(end)}. This opportunity cost can be positive or negative and is not an actual fill.`,
      `Positive shortfall means worse than arrival for the intended side. Timing + crossing + fees + unfilled opportunity equals total. Relative cost in this fictional path is not a recommendation.`,
    ],
    scores,
  };
}
