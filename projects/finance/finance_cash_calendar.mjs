// A four-week cash ledger. Profile amounts are fictional INR; all arithmetic below is integer paise.
export const cashPlans = {
  apprentice: {
    label: 'First payslip',
    opening: 3200,
    pay: 12200,
    rent: 7700,
    daily: 220,
    weekly: 950,
    utility: 1835,
  },
  studio: {
    label: 'Studio household',
    opening: 7800,
    pay: 18400,
    rent: 14500,
    daily: 365,
    weekly: 1250,
    utility: 2100,
  },
  repair: {
    label: 'Repair shop',
    opening: 12600,
    pay: 24100,
    rent: 19800,
    daily: 540,
    weekly: 1620,
    utility: 3210,
  },
  care: {
    label: 'Care team',
    opening: 5300,
    pay: 15150,
    rent: 9200,
    daily: 305,
    weekly: 1130,
    utility: 1980,
  },
  shared: {
    label: 'Shared flat',
    opening: 9400,
    pay: 17100,
    rent: 11200,
    daily: 410,
    weekly: 750,
    utility: 1460,
  },
};
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const integer = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
export function creditDay(d, start, delay) {
  if (!integer(d, 1, 28) || !integer(start, 0, 6) || !integer(delay, 0, 5))
    throw RangeError('Use whole day and weekday offsets.');
  let t = d + delay;
  while ((start + t - 1) % 7 >= 5) t++;
  return t;
}
export function runCalendar(i) {
  if (
    !i ||
    typeof i.plan !== 'string' ||
    !Object.hasOwn(cashPlans, i.plan) ||
    !integer(i.weekday, 0, 6) ||
    !integer(i.delay, 0, 5) ||
    !integer(i.due, 1, 28) ||
    !integer(i.bill, 0, 60000)
  )
    throw RangeError('Select a plan, a valid posting delay and an in-window bill.');
  const p = cashPlans[i.plan],
    opening = p.opening * 100,
    posting = [1, 15].map((d) => creditDay(d, i.weekday, i.delay));
  let actual = opening,
    nominal = opening;
  const rows = Array.from({ length: 28 }, (_, k) => {
    const day = k + 1,
      scheduled = day === 1 || day === 15 ? p.pay * 100 : 0,
      posted = posting.includes(day) ? p.pay * 100 : 0,
      regular =
        100 *
        (p.daily +
          (day === 2 ? p.rent : 0) +
          (day === 12 ? p.utility : 0) +
          (day % 7 === 0 ? p.weekly : 0)),
      bill = day === i.due ? 100 * i.bill : 0;
    actual += posted - regular - bill;
    nominal += scheduled - regular - bill;
    return {
      day,
      weekday: weekdays[(i.weekday + k) % 7],
      posted,
      scheduled,
      regular,
      bill,
      actual,
      nominal,
    };
  });
  const low = rows.reduce((a, b) => (b.actual < a.actual ? b : a)),
    short = rows.filter((x) => x.actual < 0);
  return {
    opening,
    posting,
    rows,
    scores: {
      minimum: low.actual,
      worstDay: low.day,
      topUp: Math.max(0, -low.actual),
      firstShort: short[0]?.day ?? null,
      shortDays: short.length,
      nominalMin: Math.min(...rows.map((r) => r.nominal)),
      end: actual,
    },
  };
}
