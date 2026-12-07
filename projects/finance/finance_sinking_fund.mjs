// Synthetic household goals. Nominal costs and opening cash are INR; drift is monthly basis points.
export const goals = {
  kit: { label: 'Tool kit', price: 24000, opening: 3000, drift: 0 },
  course: { label: 'Course fees', price: 68000, opening: 12600, drift: 24 },
  moving: { label: 'Moving fund', price: 94000, opening: 18500, drift: 32 },
  roof: { label: 'Roof repairs', price: 245000, opening: 45500, drift: 47 },
  desk: { label: 'Studio desk', price: 75000, opening: 72200, drift: 12 },
  care: { label: 'Care reserve', price: 180000, opening: 56000, drift: 18 },
};
export const pauses = {
  none: 'No skipped deposit',
  first: 'Skip first month',
  middle: 'Skip middle month',
  last: 'Skip final month',
};
export function runSinking(i) {
  if (
    !i ||
    !Object.hasOwn(goals, i.goal) ||
    !Object.hasOwn(pauses, i.pause) ||
    !Number.isInteger(i.months) ||
    i.months < 3 ||
    i.months > 72 ||
    !Number.isInteger(i.rate) ||
    i.rate < 0 ||
    i.rate > 100
  )
    throw RangeError(
      'Choose a listed goal and pause, 3–72 months, and 0–100 basis points of monthly yield.',
    );
  const g = goals[i.goal],
    opening = 100 * g.opening,
    initialTarget = 100 * g.price,
    skip = { none: 0, first: 1, middle: Math.ceil(i.months / 2), last: i.months }[i.pause];
  let target = initialTarget;
  const goalsAt = Array.from(
    { length: i.months },
    () => (target += Math.ceil((target * g.drift) / 10000)),
  );
  function track(payment, visit) {
    let bal = opening;
    for (let m = 1; m <= i.months; m++) {
      const interest = Math.floor((bal * i.rate) / 10000),
        deposit = m === skip ? 0 : payment;
      bal += interest + deposit;
      visit?.({ m, interest, deposit, bal, target: goalsAt[m - 1] });
    }
    return bal;
  }
  // Monotone search in paise, with a feasible upper bound (at least one deposit can be made).
  let lo = 0,
    hi = target;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (track(mid) >= target) hi = mid;
    else lo = mid + 1;
  }
  const required = lo,
    naive = Math.max(0, Math.ceil((initialTarget - opening) / i.months)),
    rows = [],
    end = track(required, (r) => rows.push(r)),
    naiveEnd = track(naive, (r) => (rows[r.m - 1].naive = r.bal));
  return {
    opening,
    initialTarget,
    skip,
    rows,
    scores: {
      required,
      target,
      end,
      shortOne: required === 0 ? null : target - track(required - 1),
      naive,
      naiveEnd,
      paid: rows.reduce((s, r) => s + r.deposit, 0),
      interest: rows.reduce((s, r) => s + r.interest, 0),
    },
  };
}
