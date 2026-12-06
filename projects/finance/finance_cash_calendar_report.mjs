import { cashPlans } from './finance_cash_calendar.mjs';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (n) => inr.format(n / 100);
export function deskReport(i, { opening, posting, rows, scores: s }) {
  return {
    headline: `${cashPlans[i.plan].label} · payday liquidity`,
    metrics: [
      ['Minimum posted cash', money(s.minimum), `At the day ${s.worstDay} close`],
      ['Extra opening cash', money(s.topUp), 'To keep every daily close nonnegative'],
      [
        'First negative close',
        s.firstShort === null ? 'None' : 'Day ' + s.firstShort,
        `${s.shortDays} negative closes`,
      ],
      ['Day 28 balance', money(s.end), 'After all credits and bills'],
    ],
    witnesses: [
      { name: 'Lowest balance', row: s.worstDay - 1 },
      ...(s.firstShort === null
        ? []
        : [{ name: 'First funding gap', row: s.firstShort - 1 }]),
    ],
    chart: {
      unit: 'paise',
      labels: rows.map((r) => 'D' + r.day),
      series: [
        { name: 'Posted cash', values: rows.map((r) => r.actual) },
        { name: 'Scheduled cash', values: rows.map((r) => r.nominal) },
      ],
    },
    table: {
      headers: [
        'Day',
        'Nominal credit',
        'Posted credit',
        'Regular bills',
        'One-off bill',
        'Scheduled cash',
        'Posted cash',
      ],
      rows: rows.map((r) => [
        `${r.day} ${r.weekday}`,
        money(r.scheduled),
        money(r.posted),
        money(r.regular),
        money(r.bill),
        money(r.nominal),
        money(r.actual),
      ]),
    },
    notes: [
      `Opening cash ${money(opening)}. Paychecks nominally arrive on days 1 and 15; the applied lag and weekend roll put the credits on days ${posting.join(' and ')}.`,
      `Credits post before daily costs, rent on day 2, utilities on day 12, weekly bills every seventh day and the chosen one-off. Negative balances indicate an unfunded plan, not approved credit.`,
      `The extra opening cash only addresses negative daily closing balances in this four-week illustration. No holidays, overdraft charges, real payroll or live accounts.`,
    ],
    scores: s,
  };
}
