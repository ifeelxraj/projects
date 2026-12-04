// An authored, reproducible fiction, NOT market data. Prices are integer paise.
export const START = 94,
  LAST = 374,
  TICK = 5;
export const scenarios = {
  rotation: 'Sector rotation',
  range: 'Range day',
  rebound: 'Late recovery',
};
export const instruments = [
  [
    'VYRA',
    'Vyra Semiconductors',
    'Technology',
    128475,
    'Chip design and embedded compute.',
  ],
  ['NILA', 'Nila Gridworks', 'Energy', 67235, 'Grid equipment and distributed power.'],
  ['ARVO', 'Arvo Mobility', 'Industrials', 93415, 'Transit and light electric vehicles.'],
  ['KESR', 'Kesar Foods', 'Consumer', 42850, 'Packaged food and cold-chain distribution.'],
  ['REVA', 'Reva Finance', 'Financials', 152690, 'Business lending and payments.'],
  ['TULA', 'Tula Health', 'Healthcare', 80580, 'Diagnostics and outpatient services.'],
  [
    'MORI',
    'Mori Networks',
    'Technology',
    118420,
    'Network infrastructure and optical links.',
  ],
  ['OMBR', 'Ombra Freight', 'Industrials', 31675, 'Rail logistics and regional freight.'],
].map(([symbol, name, sector, base, about], i) => ({
  symbol,
  name,
  sector,
  base,
  about,
  i,
}));
const bySymbol = new Map(instruments.map((a) => [a.symbol, a]));
export function instrument(symbol) {
  const a = bySymbol.get(symbol);
  if (!a) throw RangeError('Choose a listed fictional instrument.');
  return a;
}
export function checkTick(t) {
  if (!Number.isInteger(t) || t < 0 || t > LAST)
    throw RangeError('Minute outside the session.');
}
export function time(t) {
  checkTick(t);
  const n = 9 * 60 + 15 + t;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}
const wire = [
  [
    0,
    'Opening auction',
    'All eight instruments enter continuous paper trading.',
    'All sectors',
  ],
  [
    42,
    'Early breadth',
    'Grid suppliers and chip designers lead the first rotation.',
    'Technology',
  ],
  [
    80,
    'Tender window',
    'A fictional equipment tender is repriced in the grid basket.',
    'Energy',
  ],
  [
    121,
    'Freight update',
    'Dispatch estimates shift for the transport basket.',
    'Industrials',
  ],
  [182, 'Midday survey', 'A fictional consumption survey lands on the desk.', 'Consumer'],
  [
    242,
    'Capacity note',
    'Capacity revisions reach the chip and network desks.',
    'Technology',
  ],
  [
    310,
    'Late rotation',
    'Portfolio rebalancing changes late-session liquidity.',
    'All sectors',
  ],
  [
    374,
    'Closing print',
    'The paper session is complete. Unfilled day orders expire.',
    'All sectors',
  ],
];
export function bulletin(t) {
  checkTick(t);
  return wire
    .filter((e) => e[0] <= t)
    .map(([tick, title, body, sector]) => ({ tick, title, body, sector, time: time(tick) }))
    .reverse();
}
function rng(n) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
const grid = (x) => Math.max(100, Math.round(x / TICK) * TICK),
  cache = new Map();
function tape(symbol, scene) {
  const a = instrument(symbol);
  if (!Object.hasOwn(scenarios, scene)) throw RangeError('Unknown replay scenario.');
  const k = symbol + ':' + scene;
  if (cache.has(k)) return cache.get(k);
  const mode = Object.keys(scenarios).indexOf(scene),
    rand = rng(198429 + (a.i + 1) * 631 + mode * 40009);
  let prior = grid(a.base * (1 + ((a.i % 3) - 1) * 0.001)),
    out = [];
  for (let t = 0; t <= LAST; t++) {
    const sector = Math.sin((a.i + 1) * 1.84),
      drift =
        mode === 0
          ? (t < 125 ? 1 : t < 250 ? -1 : 0.45) * sector * 0.00036
          : mode === 2
            ? t < 140
              ? -0.0003
              : 0.00032
            : 0;
    const cyc = 0.00041 * Math.sin(t / 10 + a.i) + 0.00025 * Math.cos(t / 23 + a.i * 2);
    const pull = mode === 1 ? ((a.base - prior) / a.base) * 0.035 : 0;
    const o = prior,
      c = grid(o * (1 + drift + cyc + pull + (rand() - 0.5) * 0.0021)),
      h = grid(Math.max(o, c) * (1 + rand() * 0.0012)),
      l = grid(Math.min(o, c) * (1 - rand() * 0.001));
    const v = Math.floor(
      (2800 + rand() * 7100) *
        (1 + (Math.abs(c - o) / o) * 230 + (t < 35 || t > 330 ? 0.7 : 0)),
    );
    out.push(Object.freeze({ t, o, h, l, c, v }));
    prior = c;
  }
  cache.set(k, out);
  return out;
}
export function history(symbol, scene, through) {
  checkTick(through);
  return tape(symbol, scene).slice(0, through + 1);
}
export function bar(symbol, scene, t) {
  checkTick(t);
  return tape(symbol, scene)[t];
}
export function book(symbol, scene, t, used = {}) {
  const a = instrument(symbol),
    b = bar(symbol, scene, t);
  const step = Math.max(TICK, gridStep(b.c)),
    spread = step * (1 + Number(t % 17 === 0));
  function levels(side) {
    return Array.from({ length: 5 }, (_, i) => {
      const key = `${symbol}:${side}:${i}`,
        price = b.c + (side === 'ask' ? 1 : -1) * (spread + i * step),
        size =
          30 +
          ((b.v + (i + 1) * 47 + (a.i + 2) * 23 + (side === 'ask' ? 11 : 71)) % 135) +
          i * 23;
      return { key, price, qty: Math.max(0, size - (used[key] ?? 0)) };
    });
  }
  return { asks: levels('ask'), bids: levels('bid') };
}
const gridStep = (p) => Math.max(TICK, Math.round((p * 0.0001) / TICK) * TICK);
export function aggregate(bars, minutes) {
  if (![1, 5, 15].includes(minutes))
    throw RangeError('Interval must be 1, 5 or 15 minutes.');
  const out = [];
  let sum = 0,
    vol = 0;
  for (const b of bars) {
    sum += (b.h + b.l + b.c) * b.v;
    vol += b.v;
    const bucket = Math.floor(b.t / minutes),
      prior = out.at(-1);
    if (!prior || prior.bucket !== bucket)
      out.push({
        bucket,
        t: b.t,
        end: b.t,
        o: b.o,
        h: b.h,
        l: b.l,
        c: b.c,
        v: b.v,
        vwap: Math.round(sum / (3 * vol)),
      });
    else
      Object.assign(prior, {
        end: b.t,
        h: Math.max(prior.h, b.h),
        l: Math.min(prior.l, b.l),
        c: b.c,
        v: prior.v + b.v,
        vwap: Math.round(sum / (3 * vol)),
      });
  }
  return out;
}
export function overview(scene, t) {
  checkTick(t);
  return instruments.map((a) => {
    const bars = history(a.symbol, scene, t),
      last = bars.at(-1);
    return {
      ...a,
      price: last.c,
      bps: Math.round(10000 * (last.c / a.base - 1)),
      high: Math.max(...bars.map((b) => b.h)),
      low: Math.min(...bars.map((b) => b.l)),
      volume: bars.reduce((s, b) => s + b.v, 0),
      spark: bars
        .filter((_, i) => i % Math.max(1, Math.floor(bars.length / 28)) === 0 || i === t)
        .map((b) => b.c),
    };
  });
}
