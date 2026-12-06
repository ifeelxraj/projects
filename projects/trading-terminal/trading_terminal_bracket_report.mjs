import { time } from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100);
export function deskReport(i, { rows, entry, reason, scores: s }) {
  return {
    headline: `${i.symbol} · bracket exit bounds`,
    metrics: [
      ['First exit', time(s.exitAt), reason],
      ['Low net per share', money(s.lowNet), `Sell at ${money(s.low)}`],
      ['High net per share', money(s.highNet), `Sell at ${money(s.high)}`],
      [
        'Outcome width',
        money(s.high - s.low),
        s.high === s.low ? 'Determinate in this model' : 'Intrabar order unresolved',
      ],
    ],
    witnesses: [{ name: 'First exit', row: s.exitAt - i.start }],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => time(r.t)),
      series: [
        { name: 'Low exit or mark', values: rows.map((r) => r.low) },
        { name: 'High exit or mark', values: rows.map((r) => r.high) },
        { name: 'Tape close', values: rows.map((r) => r.c) },
      ],
    },
    table: {
      headers: [
        'Time · IST',
        'Open',
        'High',
        'Low',
        'Close',
        'Low exit or mark',
        'High exit or mark',
        'State',
      ],
      rows: rows.map((r) => [
        time(r.t),
        ...[r.o, r.h, r.l, r.c, r.low, r.high].map(money),
        r.note,
      ]),
    },
    notes: [
      `Assume one long share entered at the ${time(i.start)} close, ${money(entry)}. Check only the NEXT 30 candles. Stop ${money(s.stop)}, target ${money(s.target)}; round the distances outwards to the ₹0.05 grid.`,
      `An open beyond a barrier fills at that open. Otherwise a single touch fills at the barrier; two touches in one candle leave the two admissible outcomes. If neither fires, exit at the final close. The sibling ticket is cancelled, with no re-entry.`,
      `Net per share deducts ${money(FEE)} on both purchase and sale. The chart plots gross exit prices after the trigger, not a realised account. No queue, depth, latency, additional slippage or actual order.`,
    ],
    scores: s,
  };
}
