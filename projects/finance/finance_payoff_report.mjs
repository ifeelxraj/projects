const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }),
  money = (v) => inr.format(v / 100);
export function payoffReport(i, { loans, rate: a, balance: b, scores }) {
  const saved = b.interest - a.interest,
    n = Math.max(a.rows.length, b.rows.length),
    line = (r, m) => (m === 0 ? r.opening : (r.rows[m - 1]?.balance ?? 0)),
    months = (x) => (x === null ? 'Beyond 360 months' : `${x} months`);
  const labels = Array.from({ length: n + 1 }, (_, m) => 'M' + m);
  return {
    headline: `${i.profile[0].toUpperCase() + i.profile.slice(1)} · repayment comparison`,
    metrics: [
      ['Rate-first interest', money(a.interest), months(a.months)],
      ['Balance-first interest', money(b.interest), months(b.months)],
      ['Interest difference', money(saved), 'Balance-first minus rate-first'],
      [
        'First loan retired',
        `M${a.firstClosed} / M${b.firstClosed}`,
        'Rate-first / balance-first',
      ],
    ],
    chart: {
      unit: 'paise',
      labels,
      series: [
        { name: 'Rate-first outstanding', values: labels.map((_, m) => line(a, m)) },
        { name: 'Balance-first outstanding', values: labels.map((_, m) => line(b, m)) },
      ],
    },
    table: {
      headers: [
        'Month',
        'Rate-first interest',
        'Balance-first interest',
        'Rate-first balance',
        'Balance-first balance',
      ],
      rows: labels
        .slice(1)
        .map((_, j) => [
          j + 1,
          money(a.rows[j]?.charges.reduce((p, q) => p + q, 0) ?? 0),
          money(b.rows[j]?.charges.reduce((p, q) => p + q, 0) ?? 0),
          money(line(a, j + 1)),
          money(line(b, j + 1)),
        ]),
    },
    notes: [
      ...loans.map(
        (l, k) =>
          `Loan ${k + 1}: ${money(l.balance)} outstanding, ${(l.apr / 100).toFixed(2)}% nominal APR, ${money(l.minimum)} monthly minimum.`,
      ),
      `Monthly budget ${money(a.budget)} stays fixed after a loan closes. One-off ${money(i.windfall * 100)} in month ${i.month} is used only if debt remains.`,
      `Interest is rounded half up to one paisa per loan per month. After minimums, prioritise highest APR or smallest remaining balance; ties go to loan one. No prepayment penalty or new borrowing.`,
    ],
    scores,
  };
}
