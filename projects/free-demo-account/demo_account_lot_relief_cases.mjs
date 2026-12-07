import assert from 'node:assert/strict';
import { instruments, scenarios, bar, LAST } from '../stock-market/stock_market_tape.mjs';
import { FEE } from '../trading-terminal/trading_terminal_exchange.mjs';
import { runLotRelief, reliefWindow, programs } from './demo_account_lot_relief.mjs';
export const deskStudy = {
  key: 'lotrelief',
  slug: 'free-demo-account',
  stem: 'demo_account_lot_relief',
  prefix: 'L',
  count: 2496,
  title: 'Lot relief reconciliation',
  subtitle:
    'Keep cash unchanged while comparing how three accounting policies allocate realised and open gains.',
  fields: [
    {
      key: 'symbol',
      label: 'Fictional holding',
      options: instruments.map((a) => ({ value: a.symbol, label: a.name })),
    },
    {
      key: 'scene',
      label: 'Replay',
      options: Object.entries(scenarios).map(([value, label]) => ({ value, label })),
    },
    { key: 'start', label: 'First buy · minute', min: 0, max: LAST - reliefWindow },
    {
      key: 'schedule',
      label: 'Share schedule',
      options: Object.entries(programs).map(([value, x]) => ({ value, label: x.label })),
    },
  ],
  run: runLotRelief,
  make: cases,
  check: checkLotRelief,
};
function* cases() {
  let k = 0;
  for (const { symbol } of instruments)
    for (const scene of Object.keys(scenarios))
      for (const start of [0, 12, 24, 45, 62, 80, 94, 118, 151, 182, 214, 252, 340])
        for (const schedule of Object.keys(programs)) {
          const inputs = { symbol, scene, start, schedule };
          yield {
            id: 'L-' + String(++k).padStart(4, '0'),
            inputs,
            expected: runLotRelief(inputs).scores,
          };
        }
}
// Independent unit inventory, not aggregate relief lots. The remaining pooled basis is rounded UP; realised gains follow from cash + unreleased basis.
export function checkLotRelief(c) {
  const i = c.inputs,
    a = [],
    b = [],
    fee = BigInt(FEE);
  let cash = 0n,
    fees = 0n,
    pool = 0n;
  programs[i.schedule].trades.forEach((delta, k) => {
    const px = BigInt(bar(i.symbol, i.scene, i.start + [0, 4, 11, 17, 28][k]).c),
      q = BigInt(Math.abs(delta));
    fees += fee * q;
    if (delta > 0) {
      const cost = px + fee;
      for (let j = 0; j < delta; j++) {
        a.push(cost);
        b.push(cost);
      }
      cash -= q * cost;
      pool += q * cost;
    } else {
      const n = BigInt(a.length);
      assert.ok(q <= n);
      pool = (pool * (n - q) + n - 1n) / n;
      a.splice(0, -delta);
      b.splice(b.length + delta, -delta);
      cash += q * (px - fee);
    }
  });
  const add = (s, x) => s + x,
    first = a.reduce(add, 0n),
    last = b.reduce(add, 0n),
    mark = BigInt(bar(i.symbol, i.scene, i.start + reliefWindow).c);
  assert.equal(a.length, b.length);
  assert.deepEqual(c.expected, {
    units: a.length,
    fees: Number(fees),
    net: Number(cash + mark * BigInt(a.length)),
    fifoReal: Number(cash + first),
    lifoReal: Number(cash + last),
    poolReal: Number(cash + pool),
    fifoBasis: Number(first),
    lifoBasis: Number(last),
    poolBasis: Number(pool),
  });
  return c;
}
