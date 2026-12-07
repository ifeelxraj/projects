import { time } from './stock_market_tape.mjs';
const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => fmt.format(n / 100);
export function deskReport(i, { rows, mass, scores: s }) {
  return {
    headline: `${i.symbol} · ${i.lag}-minute loss tail`,
    metrics: [
      [
        'Mean in worst tail',
        money(s.tailMean),
        `${i.tail}% of ${rows.length} overlapping observations`,
      ],
      [
        'Tail cutoff',
        money(s.cutoff),
        `${s.included} rows carry ${mass / 100} rows of mass`,
      ],
      [
        'Largest observed loss',
        money(s.worst),
        `${time(s.worstStart)} → ${time(s.worstStart + i.lag)} IST`,
      ],
      [
        'Losing windows',
        `${s.losing} / ${rows.length}`,
        'Positive loss means a price decline',
      ],
    ],
    witnesses: [
      { name: 'Worst holding window', row: s.worstStart - i.start },
      { name: 'Tail boundary', row: s.cutStart - i.start },
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => time(r.t)),
      series: [
        { name: 'One-share loss', values: rows.map((r) => r.loss) },
        { name: 'Sample cutoff', values: rows.map(() => s.cutoff) },
        { name: 'Tail mean', values: rows.map(() => s.tailMean) },
      ],
    },
    table: {
      headers: [
        'Entry · IST',
        'Exit · IST',
        'Entry close',
        'Exit close',
        'Signed loss',
        'Tail weight',
      ],
      rows: rows.map((r) => [
        time(r.t),
        time(r.exit),
        money(r.entryPrice),
        money(r.exitPrice),
        money(r.loss),
        `${r.weight}%`,
      ]),
    },
    notes: [
      `Each row is a different one-share entry held for ${i.lag} minutes. Positive values are losses; negative values are gains. No fees, spreads, or overlapping account positions are simulated.`,
      `Order the completed sample by signed loss, most adverse first, with earlier entries first at ties. Assign exactly ${mass / 100} observations of tail mass; the boundary row can be fractional. The table’s weight is a fraction of ONE observation.`,
      `Cutoff and mean describe the completed fictional sample, not levels known at each earlier entry. Overlapping windows are not independent. This is not a probability forecast or a promised loss limit.`,
    ],
    scores: s,
  };
}
