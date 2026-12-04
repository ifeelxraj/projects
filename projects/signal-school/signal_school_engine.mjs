// All budgets are inclusive. Compare integer products, not a rounded display value.
const shapes = {
  sum: 2,
  net: 2,
  min: 2,
  max: 2,
  pct: 2,
  permille: 2,
  ratio: 2,
  contrast: 2,
  overlap: 4,
};
const slug = (v) => typeof v === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(v);
const ints = (x) =>
  Array.isArray(x) && x.every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 10000000);
const unique = (a) => new Set(a).size === a.length;
export function course(c) {
  if (
    !c ||
    !slug(c.id) ||
    !c.title ||
    !c.purpose ||
    !c.scope ||
    c.rules?.length !== 7 ||
    c.missions?.length !== 6
  )
    throw Error('Incomplete course.');
  for (const r of c.rules) {
    if (
      !r ||
      !slug(r.id) ||
      !Object.hasOwn(shapes, r.op) ||
      !['min', 'max'].includes(r.side) ||
      !r.label ||
      !r.unit ||
      !r.why ||
      !r.repair ||
      !ints([r.cap, r.step]) ||
      !r.step ||
      !r.cap ||
      r.fields?.length !== shapes[r.op] ||
      !r.fields.every((f) => typeof f === 'string' && f.trim())
    )
      throw Error('Invalid rule contract.');
  }
  for (const m of c.missions) {
    if (
      !slug(m.id) ||
      !m.name ||
      !m.brief ||
      !ints(m.limits) ||
      m.limits.length !== 7 ||
      m.limits.some(
        (x, i) =>
          x > c.rules[i].cap ||
          (c.rules[i].side === 'min' ? x === 0 : x === c.rules[i].cap),
      )
    )
      throw Error('Invalid mission budget.');
  }
  if (!unique(c.rules.map((r) => r.id)) || !unique(c.missions.map((m) => m.id)))
    throw Error('Duplicate contract identity.');
  return c;
}
export function measure(op, x) {
  if (!Object.hasOwn(shapes, op) || !ints(x) || x.length !== shapes[op])
    throw Error('Enter bounded, nonnegative whole measurements.');
  const [a, b, c, d] = x;
  switch (op) {
    case 'sum':
      return [a + b, 1];
    case 'net':
      if (b > a) throw Error('A deduction cannot exceed its total.');
      return [a - b, 1];
    case 'min':
      return [Math.min(a, b), 1];
    case 'max':
      return [Math.max(a, b), 1];
    case 'overlap':
      if (b < a || d < c) throw Error('An interval ends before it begins.');
      return [Math.max(0, Math.min(b, d) - Math.max(a, c)), 1];
    case 'contrast':
      if (a < b || a > 1000 || b > 1000)
        throw Error('Light luminance must be at least dark luminance, both at most 1000.');
      return [100 * (a + 50), b + 50];
    default:
      if (!b) throw Error('A rate needs a positive denominator.');
      if (op !== 'ratio' && a > b)
        throw Error('The included count cannot exceed the sample size.');
      return [a * (op === 'pct' ? 100 : op === 'permille' ? 1000 : 1), b];
  }
}
export function evaluate(c, m, x) {
  if (!Array.isArray(x) || x.length !== c.rules.length)
    throw Error('Supply one reading for each rule.');
  return c.rules.map((r, i) => {
    const [n, d] = measure(r.op, x[i]),
      limit = m.limits[i],
      delta = n - limit * d;
    return { id: r.id, n, d, limit, ok: r.side === 'min' ? delta >= 0 : delta <= 0 };
  });
}
export const holds = (report) => report.filter((r) => !r.ok).map((r) => r.id);
export const code = (c, m, n) => `${c.id}.${m.id}.${String(n).padStart(3, '0')}`;
export function address(id) {
  const v =
    typeof id === 'string' &&
    /^([a-z][a-z0-9-]{0,39})\.([a-z][a-z0-9-]{0,39})\.(\d{3})$/.exec(id);
  if (!v || +v[3] < 1 || +v[3] > 128) throw Error('Unknown case address.');
  return [v[1], v[2], +v[3]];
}
export const target = (r, v) =>
  `${r.side === 'min' ? 'at least' : 'at most'} ${v} ${r.unit}`;
export function verifyCase(c, m, row, num) {
  if (
    row.id !== code(c, m, num) ||
    !Array.isArray(row.expect) ||
    !Array.isArray(row.repairs)
  )
    throw Error('Invalid case identity.');
  const names = holds(evaluate(c, m, row.x));
  if (JSON.stringify(names) !== JSON.stringify(row.expect))
    throw Error('Oracle disagrees with evidence.');
  if (row.repairs.length !== names.length) throw Error('Wrong repair set.');
  const fixed = [...row.x];
  row.repairs.forEach(([i, v], k) => {
    if (!Number.isInteger(i) || c.rules[i]?.id !== names[k])
      throw Error('Unrelated repair.');
    fixed[i] = v;
  });
  if (holds(evaluate(c, m, fixed)).length) throw Error('Repair witness fails.');
  if (!Array.isArray(row.swap) || row.swap.length !== 2)
    throw Error('Missing counterfactual.');
  const [j, v] = row.swap;
  if (!Number.isInteger(j) || !c.rules[j]) throw Error('Bad counterfactual index.');
  const alt = [...row.x];
  alt[j] = v;
  const result = holds(evaluate(c, m, alt)),
    diff = c.rules.map((r) => r.id).filter((k) => names.includes(k) !== result.includes(k));
  if (diff.length !== 1 || diff[0] !== c.rules[j].id)
    throw Error('Counterfactual must flip exactly its own gate.');
  return names;
}
