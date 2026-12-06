import { time, scenarios } from './stock_market_tape.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100),
  count = (n) => n.toLocaleString('en-IN');
export function deskReport(i, { rows, scores: s }) {
  return {
    headline: `${i.symbol} · ${scenarios[i.scene]}`,
    metrics: [
      ['Volume-weighted close', money(s.weighted), count(s.volume) + ' observed shares'],
      ['Equal-time close', money(s.equal), `${i.length} one-minute observations`],
      ['Half of volume by', time(s.halfAt), 'Earliest inclusive close · IST'],
      ['Above running benchmark', `${s.above} / ${i.length}`, 'Before display rounding'],
    ],
    witnesses: [
      { name: 'Half of volume', row: s.halfAt - i.start },
      { name: 'Busiest bar', row: s.peakAt - i.start },
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => time(r.t)),
      series: [
        { name: 'Observed close', values: rows.map((r) => r.close) },
        { name: 'Volume-weighted close', values: rows.map((r) => r.weighted) },
        { name: 'Equal-time close', values: rows.map((r) => r.equal) },
      ],
    },
    table: {
      headers: [
        'Time · IST',
        'Close',
        'Shares',
        'Cumulative shares',
        'Volume-weighted close',
        'Equal-time close',
        'Exact relation',
      ],
      rows: rows.map((r) => [
        time(r.t),
        money(r.close),
        r.volume,
        r.cumulative,
        money(r.weighted),
        money(r.equal),
        ['Below', 'Equal', 'Above'][r.relation + 1],
      ]),
    },
    notes: [
      `The window includes ${time(rows[0].t)} through ${time(rows.at(-1).t)}. Busiest one-minute bar first occurs at ${time(s.peakAt)} IST.`,
      `These are bar-close proxies: weight each close by its reported volume or by one minute. Intrabar trade prices are unknown; neither curve is a guaranteed fill.`,
      `Equality and above/below are decided with exact products, not the displayed rounded paise. The half-volume timestamp is the earliest bar with at least half of all shares in this completed window.`,
    ],
    scores: s,
  };
}
