import { goals } from './finance_sinking_fund.mjs';
const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (x) => fmt.format(x / 100);
export function deskReport(i, { opening, initialTarget, skip, rows, scores: s }) {
  return {
    headline: `${goals[i.goal].label} · minimum deposit`,
    metrics: [
      ['Minimum deposit', money(s.required), 'Paid at each eligible month-end'],
      ['Future goal price', money(s.target), `After ${i.months} months`],
      [
        'Gap at one paisa less',
        s.shortOne === null ? 'Not applicable' : money(s.shortOne),
        s.required ? 'Shortfall at the final close' : 'No deposit required',
      ],
      [
        'Naive final balance',
        money(s.naiveEnd),
        `Nominal split ${money(s.naive)} per eligible month`,
      ],
    ],
    witnesses: [
      ...(skip ? [{ name: 'Skipped deposit', row: skip - 1 }] : []),
      { name: 'Funding proof', row: i.months - 1 },
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => 'M' + r.m),
      series: [
        { name: 'Minimum-plan balance', values: rows.map((r) => r.bal) },
        { name: 'Goal price', values: rows.map((r) => r.target) },
        { name: 'Naive balance', values: rows.map((r) => r.naive) },
      ],
    },
    table: {
      headers: [
        'Month',
        'Interest',
        'Deposit',
        'Fund balance',
        'Goal price',
        'Naive balance',
      ],
      rows: rows.map((r) => [
        r.m,
        ...[r.interest, r.deposit, r.bal, r.target, r.naive].map(money),
      ]),
    },
    notes: [
      `Open with ${money(opening)} against a ${money(initialTarget)} goal. On each opening balance credit ${i.rate} basis points of monthly yield, rounding down to one paisa. Then apply the scheduled deposit.`,
      `The fictional goal price grows ${goals[i.goal].drift} basis points per month, rounding each price up. The naive split ignores that drift, interest and any skipped contribution when choosing its fixed installment.`,
      `Minimum means the smallest nonnegative whole-paisa installment that meets the FINAL goal. This is a deterministic illustration, not a promised yield or an actual deposit.`,
    ],
    scores: s,
  };
}
