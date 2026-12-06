import assert from 'node:assert/strict';
import { cashPlans, weekdays, runCalendar } from './finance_cash_calendar.mjs';
export const deskStudy = {
  key: 'calendar',
  slug: 'finance',
  prefix: 'C',
  stem: 'finance_cash_calendar',
  count: 1260,
  title: 'Payday liquidity',
  subtitle: 'Find the extra opening cash needed when a paycheck reaches the ledger late.',
  fields: [
    {
      key: 'plan',
      label: 'Household',
      options: Object.entries(cashPlans).map(([value, p]) => ({ value, label: p.label })),
    },
    {
      key: 'weekday',
      label: 'Weekday of day one',
      options: weekdays.map((label, value) => ({ value, label })),
    },
    { key: 'delay', label: 'Payroll processing · days', min: 0, max: 5 },
    { key: 'due', label: 'One-off bill day', min: 1, max: 28 },
    { key: 'bill', label: 'One-off bill · INR', min: 0, max: 60000 },
  ],
  run: runCalendar,
  make: cases,
  check: checkCalendar,
};
function* cases() {
  let n = 0;
  for (const plan of Object.keys(cashPlans))
    for (let weekday = 0; weekday < 7; weekday++)
      for (const delay of [0, 1, 3])
        for (const due of [2, 9, 16, 24])
          for (const bill of [750, 4800, 16000]) {
            const inputs = { plan, weekday, delay, due, bill };
            yield {
              id: 'C-' + String(++n).padStart(4, '0'),
              inputs,
              expected: runCalendar(inputs).scores,
            };
          }
}
// Independent prefix formula: count cleared paydays and recurring bills due by each close.
// No running ledger and no call to the production credit-day function.
export function checkCalendar(c) {
  const i = c.inputs,
    p = cashPlans[i.plan],
    days = Array.from({ length: 28 }, (_, k) => k + 1),
    credits = [1, 15].map((d) => {
      const t = d + i.delay,
        w = (i.weekday + t - 1) % 7;
      return t + [0, 0, 0, 0, 0, 2, 1][w];
    });
  function balance(d, dates) {
    const pay = BigInt(p.pay) * BigInt(dates.filter((t) => t <= d).length),
      spent =
        BigInt(p.daily) * BigInt(d) +
        BigInt(p.weekly) * BigInt(Math.floor(d / 7)) +
        BigInt(
          (d >= 2 ? p.rent : 0) + (d >= 12 ? p.utility : 0) + (d >= i.due ? i.bill : 0),
        );
    return Number(100n * (BigInt(p.opening) + pay - spent));
  }
  const ends = days.map((d) => balance(d, credits)),
    min = Math.min(...ends),
    short = days.filter((d) => ends[d - 1] < 0);
  assert.deepEqual(c.expected, {
    minimum: min,
    worstDay: ends.indexOf(min) + 1,
    topUp: Math.max(0, -min),
    firstShort: short[0] ?? null,
    shortDays: short.length,
    nominalMin: Math.min(...days.map((d) => balance(d, [1, 15]))),
    end: ends.at(-1),
  });
  return c;
}
