import { evaluate, target } from './signal_school_engine.mjs'; // A CSV cell never becomes a formula, even if a future editorial label begins with punctuation.
export const cell = (value) => {
  let s = String(value);
  if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
};
export function table(st) {
  const { c, m, row } = st;
  return evaluate(c, m, row.x).map((q, i) => ({
    case_id: row.id,
    gate: q.id,
    label: c.rules[i].label,
    numerator: q.n,
    denominator: q.d,
    unit: c.rules[i].unit,
    comparison: c.rules[i].side,
    limit: q.limit,
    state: q.ok ? 'clear' : 'hold',
  }));
}
export function csv(st) {
  const rows = table(st),
    keys = Object.keys(rows[0]);
  return (
    [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((a) => a.map(cell).join(','))
      .join('\r\n') + '\r\n'
  );
}
export function handout(st) {
  const { c, m, row } = st,
    rs = evaluate(c, m, row.x);
  return [
    `SIGNAL SCHOOL / ${row.id}`,
    m.name,
    m.brief,
    c.scope,
    '',
    ...rs.map((q, i) => {
      const r = c.rules[i];
      return `${i + 1}. ${r.label} — ${q.ok ? 'CLEAR' : 'HOLD'}\n   ${r.fields.map((f, j) => f + ': ' + row.x[i][j]).join('; ')}\n   Measured ${q.n}/${q.d} ${r.unit}; requires ${target(r, q.limit)}. ${q.ok ? r.why : r.repair}`;
    }),
    '',
    'Synthetic classroom data. Do not interpret exercise frequencies as real-world incidence.',
  ].join('\n');
}
export function reportDesk(d) {
  const s = d.module(
    'report-room',
    'Field report',
    'After checking your marks, download the exact numerator and denominator for each gate, or a printable plain-language review.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<div class="actions"><button id="report-csv" disabled>Export seven-gate CSV</button><button id="report-text" disabled>Download field report</button></div>',
  );
  function locked(v) {
    d.$('report-csv').disabled = d.$('report-text').disabled = v;
  }
  d.onCase(() => locked(true));
  d.onGrade(() => locked(false));
  for (const [id, ext, type, render] of [
    ['report-csv', 'csv', 'text/csv;charset=utf-8', csv],
    ['report-text', 'txt', 'text/plain;charset=utf-8', handout],
  ])
    d.listen(id, 'click', () =>
      d.download(d.get().row.id + '.' + ext, render(d.get()), type),
    );
}
