import { bar, instrument, scenarios, LAST } from './stock_market_tape.mjs';
export const sampleCount = 48,
  maxLag = 12;
const round = (a, b) => Math.sign(a) * Math.floor((Math.abs(a) + b / 2) / b) || 0;
// One observation = 100 units of mass; consume exactly n*p units, not ceil(n*p/100) whole returns.
export function tailMass(losses, p) {
  if (
    !Array.isArray(losses) ||
    !losses.length ||
    losses.length > 256 ||
    !losses.every((v) => Number.isSafeInteger(v) && Math.abs(v) <= 2000000) ||
    !Number.isInteger(p) ||
    p < 1 ||
    p > 100
  )
    throw RangeError('Use bounded integer losses and a positive whole-percent tail.');
  const order = losses.map((v, k) => ({ v, k })).sort((a, b) => b.v - a.v || a.k - b.k),
    mass = losses.length * p,
    weights = losses.map(() => 0);
  let remaining = mass,
    sum = 0,
    last = 0;
  for (const { v, k } of order) {
    if (!remaining) break;
    weights[k] = Math.min(remaining, 100);
    sum += v * weights[k];
    remaining -= weights[k];
    last = k;
  }
  return {
    weights,
    cutIndex: last,
    worstIndex: order[0].k,
    cutoff: losses[last],
    tailMean: round(sum, mass),
    mass,
  };
}
export function runTail(i) {
  if (
    !i ||
    !Object.hasOwn(scenarios, i.scene) ||
    !Number.isInteger(i.start) ||
    i.start < 0 ||
    i.start > LAST - sampleCount + 1 - maxLag ||
    !Number.isInteger(i.lag) ||
    i.lag < 1 ||
    i.lag > maxLag ||
    !Number.isInteger(i.tail) ||
    i.tail < 1 ||
    i.tail > 50
  )
    throw RangeError('Choose a full replay sample, holding lag and tail percentage.');
  instrument(i.symbol);
  const rows = Array.from({ length: sampleCount }, (_, j) => {
    const t = i.start + j,
      exit = t + i.lag,
      a = bar(i.symbol, i.scene, t).c,
      b = bar(i.symbol, i.scene, exit).c;
    return { t, exit, entryPrice: a, exitPrice: b, loss: a - b };
  });
  const a = tailMass(
    rows.map((r) => r.loss),
    i.tail,
  );
  rows.forEach((r, k) => (r.weight = a.weights[k]));
  return {
    rows,
    mass: a.mass,
    scores: {
      cutoff: a.cutoff,
      tailMean: a.tailMean,
      worst: rows[a.worstIndex].loss,
      worstStart: rows[a.worstIndex].t,
      cutStart: rows[a.cutIndex].t,
      included: a.weights.filter((x) => x > 0).length,
      losing: rows.filter((r) => r.loss > 0).length,
    },
  };
}
