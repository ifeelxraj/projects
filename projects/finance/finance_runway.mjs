// Values are integer paise. All assumptions are explicit; no investment return is assumed.
export const sample = Object.freeze({
  opening: 24000000,
  income: 8500000,
  essential: 4600000,
  flex: 2200000,
  cut: 600000,
  reserve: 20000000,
  goal: 25000000,
  oneOff: 6500000,
  oneOffMonth: 5,
  months: 12,
});
export function paise(text) {
  if (typeof text !== 'string' || !/^\d{1,9}(\.\d{1,2})?$/.test(text))
    throw Error('Enter rupees with at most two decimals.');
  const [a, b = ''] = text.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
}
export function validatePlan(p) {
  if (
    !p ||
    typeof p !== 'object' ||
    Object.keys(p).length !== Object.keys(sample).length ||
    !Object.keys(sample).every((k) => Object.hasOwn(p, k))
  )
    throw Error('Use the listed plan assumptions.');
  for (const k of Object.keys(sample))
    if (!Number.isSafeInteger(p[k]) || p[k] < 0 || p[k] > 99999999999)
      throw Error('Values must be nonnegative amounts in range.');
  if (
    ![12, 24, 36].includes(p.months) ||
    p.oneOffMonth < 1 ||
    p.oneOffMonth > p.months ||
    p.cut > p.flex ||
    p.goal === 0
  )
    throw Error(
      'Choose a positive goal, a month inside the horizon, and a cut no larger than flexible spending.',
    );
  return Object.fromEntries(Object.keys(sample).map((k) => [k, p[k]]));
}
export function projectPlan(input) {
  const p = validatePlan(input);
  function path(cut) {
    const monthly = p.income - p.essential - p.flex + cut;
    let balance = p.opening,
      breach = balance < p.reserve ? 0 : null,
      goalMonth = balance - p.reserve >= p.goal ? 0 : null;
    const rows = [{ month: 0, net: 0, outlay: 0, balance }];
    for (let m = 1; m <= p.months; m++) {
      const outlay = m === p.oneOffMonth ? p.oneOff : 0,
        net = monthly - outlay;
      balance += net;
      rows.push({ month: m, net, outlay, balance });
      if (breach === null && balance < p.reserve) breach = m;
      if (goalMonth === null && balance - p.reserve >= p.goal) goalMonth = m;
    }
    return {
      monthly,
      rows,
      end: balance,
      lowest: Math.min(...rows.map((r) => r.balance)),
      breach,
      goalMonth,
    };
  }
  return { plan: p, base: path(0), alternative: path(p.cut) };
}
export function csvPlan(input) {
  const r = projectPlan(input),
    rs = (n) => (n / 100).toFixed(2);
  return (
    [
      'Month,One-off INR,Base net INR,Adjusted net INR,Base balance INR,Adjusted balance INR,Reserve INR',
      ...r.base.rows.map((v, i) =>
        [
          i,
          rs(v.outlay),
          rs(v.net),
          rs(r.alternative.rows[i].net),
          rs(v.balance),
          rs(r.alternative.rows[i].balance),
          rs(r.plan.reserve),
        ].join(','),
      ),
    ].join('\r\n') + '\r\n'
  );
}
