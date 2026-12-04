import test from 'node:test';
import assert from 'node:assert/strict';
import { START } from '../stock-market/stock_market_tape.mjs';
import { lotStatement } from './demo_account_lot_lab.mjs';
const q = { symbol: 'NILA', scene: 'range', t: START, first: 7, second: 8, sell: 5 };
test('partial liquidation keeps carried paise; a mark is not a realised gain', () => {
  const a = lotStatement(q),
    held = lotStatement({ ...q, sell: 0 }),
    flat = lotStatement({ ...q, sell: 15 });
  assert.equal(a.basis, held.basis - Math.floor(held.basis / 3));
  assert.equal(held.realised, 0);
  assert.equal(flat.basis, 0);
  assert.equal(flat.unrealised, 0);
  assert.equal(flat.equity, 100000000 + flat.realised);
  assert.throws(() => lotStatement({ ...q, sell: 16 }));
});
