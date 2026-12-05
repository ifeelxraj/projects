// Classroom convention: APR in basis points, accrual on opening principal, nearest paisa (half up) per loan/month.
const bounded = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
export function payoff(loans, { extra, windfall, month }, method) {
  if (
    !Array.isArray(loans) ||
    loans.length !== 2 ||
    loans.some(
      (l) =>
        !l ||
        !bounded(l.balance, 1, 100_000_000) ||
        !bounded(l.apr, 0, 6000) ||
        !bounded(l.minimum, 1, 100_000_000),
    )
  )
    throw RangeError('Use two bounded positive loan balances and minimum payments.');
  if (
    !bounded(extra, 0, 100_000_000) ||
    !bounded(windfall, 0, 100_000_000) ||
    !bounded(month, 1, 120) ||
    !['rate', 'balance'].includes(method)
  )
    throw RangeError('Invalid monthly extra, one-off or repayment rule.');
  const budget = loans[0].minimum + loans[1].minimum + extra,
    balances = loans.map((l) => l.balance),
    opening = balances[0] + balances[1];
  let interest = 0,
    paid = 0,
    firstClosed = null;
  const rows = [];
  for (let m = 1; m <= 360; m++) {
    const charges = balances.map((p, i) => Math.floor((p * loans[i].apr + 60000) / 120000));
    const due = balances.map((p, i) => p + charges[i]),
      payments = due.map((v, i) => Math.min(v, loans[i].minimum));
    const available = budget + (m === month ? windfall : 0);
    let free = available - payments[0] - payments[1];
    const post = due.map((d, i) => d - payments[i]);
    const order = [0, 1].sort((a, b) =>
      method === 'rate' ? loans[b].apr - loans[a].apr || a - b : post[a] - post[b] || a - b,
    );
    for (const i of order) {
      const use = Math.min(post[i], free);
      payments[i] += use;
      free -= use;
    }
    for (let i = 0; i < 2; i++) balances[i] = due[i] - payments[i];
    interest += charges[0] + charges[1];
    paid += payments[0] + payments[1];
    if (firstClosed === null && balances.some((x) => x === 0)) firstClosed = m;
    const total = balances[0] + balances[1];
    if (!Number.isSafeInteger(total) || total > 1_000_000_000)
      throw RangeError('Negative amortisation exceeds the teaching range.');
    rows.push({
      m,
      charges,
      payments,
      closing: [...balances],
      balance: total,
      interest,
      unused: free,
    });
    if (total === 0) break;
  }
  return {
    opening,
    budget,
    interest,
    paid,
    remaining: rows.at(-1).balance,
    months: rows.at(-1).balance === 0 ? rows.length : null,
    firstClosed,
    rows,
  };
}
