import { time } from '../stock-market/stock_market_tape.mjs';
import { FEE } from './trading_terminal_exchange.mjs';
const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => fmt.format(n / 100);
export function deskReport(i, { rows, scores: s }) {
  const at = (t) => (t === null ? 'Not observed' : time(t)),
    thin = rows.findIndex((r) => r.net === null);
  return {
    headline: `${i.symbol} · executable break-even`,
    metrics: [
      ['Entry fill', `${s.bought} / ${i.qty}`, `${money(s.entry)} actual entry cost`],
      [
        'Full exit windows',
        `${s.fullWindows} / ${rows.length}`,
        'Independent visible bid snapshots',
      ],
      [
        'First executable break-even',
        at(s.firstFlat),
        `Close-based mark: ${at(s.firstMark)}`,
      ],
      [
        'Best complete exit',
        s.bestNet === null ? 'Unavailable' : money(s.bestNet),
        s.bestAt === null
          ? 'No snapshot could sell the full position'
          : `Net at ${time(s.bestAt)} IST`,
      ],
    ],
    witnesses: [
      ...(thin < 0 ? [] : [{ name: 'Insufficient depth', row: thin }]),
      ...(s.firstFlat === null
        ? []
        : [{ name: 'Executable break-even', row: s.firstFlat - i.start - 1 }]),
      ...(s.bestAt === null
        ? []
        : [{ name: 'Best complete exit', row: s.bestAt - i.start - 1 }]),
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => time(r.t)),
      series: [
        { name: 'Full exit P&L', values: rows.map((r) => r.net) },
        { name: 'Close-mark P&L', values: rows.map((r) => r.marked) },
        { name: 'Break-even', values: rows.map(() => 0) },
      ],
    },
    table: {
      headers: [
        'Exit · IST',
        'Close',
        'Visible bid shares',
        'Sellable shares',
        'Cash for sellable shares',
        'Full exit P&L',
        'Close-mark P&L',
      ],
      rows: rows.map((r) => [
        time(r.t),
        money(r.close),
        r.capacity,
        r.sellable,
        money(r.cashOut),
        r.net === null ? 'Unavailable' : money(r.net),
        money(r.marked),
      ]),
    },
    notes: [
      `At ${time(i.start)} buy up to ${i.qty} shares across five ask levels. ${s.missed} unfilled shares are cancelled. Assume sufficient entry cash. Every fill, on both sides, costs ${money(FEE)} per share.`,
      `Each later minute is a separate attempted liquidation of the same ${s.bought} shares. A partial bid sweep can return cash, but cannot establish full-position P&L or break-even. Its chart point is missing, not zero or carried forward.`,
      `The comparison mark values every held share at the close less the exit fee; it is not an executable bid. No account writes, queue priority, price impact, retries or future liquidity are assumed.`,
    ],
    scores: s,
  };
}
