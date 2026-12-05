import { time, scenarios } from './stock_market_tape.mjs';
import { principal, horizon } from './stock_market_drawdown.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100),
  pct = (n) => (n / 100).toFixed(2) + '%';
export function drawdownReport(i, { symbols: [a, b], lots, cash, trace, scores: s }) {
  const interval = `${time(s.peak)} → ${time(s.trough)}`,
    recovered = s.recovered === null ? 'Not in window' : time(s.recovered);
  return {
    headline: `${a} + ${b} · ${scenarios[i.scene]}`,
    metrics: [
      ['Worst drawdown', pct(s.bps), interval],
      [
        'Recovery',
        recovered,
        s.recovered === null
          ? 'Peak not regained by final close'
          : `${s.recovered - s.trough} min after trough`,
      ],
      ['End value', money(s.end), 'Shares marked at the last close'],
      [
        'Window return',
        (s.returnBps > 0 ? '+' : '') + pct(s.returnBps),
        'Including idle cash',
      ],
    ],
    chart: {
      unit: 'paise',
      labels: trace.map((r) => time(r.t)),
      series: [
        { name: 'Portfolio NAV', values: trace.map((r) => r.nav) },
        { name: 'Running peak', values: trace.map((r) => r.high) },
      ],
    },
    table: {
      headers: [
        'Time · IST',
        a + ' close',
        b + ' close',
        'Portfolio NAV',
        'Running peak',
        'Drawdown',
      ],
      rows: trace.map((r) => [
        time(r.t),
        ...r.closes.map(money),
        money(r.nav),
        money(r.high),
        pct(r.drawdown),
      ]),
    },
    notes: [
      `Start with ${money(principal)} at ${time(i.start)}. Allocate ${i.weight}% to ${a} and ${100 - i.weight}% to ${b}; buy ${lots[0]} and ${lots[1]} whole shares respectively. Residual ${money(cash)} remains cash.`,
      `Hold for ${horizon} minutes, with ${trace.length} close marks including entry. No rebalancing, fees, interest or cash flows. These fictional closes are not executable quotes.`,
      `Worst drawdown is the greatest percentage loss from an earlier high, not the largest rupee loss. Compare exact ratios before rounding. A tie uses the earliest trough then earliest peak. Recovery is the first later mark at or above that peak. If there is no loss, all three witnesses are entry.`,
    ],
    scores: s,
  };
}
