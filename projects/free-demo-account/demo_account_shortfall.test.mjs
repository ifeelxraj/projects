import test from 'node:test';
import assert from 'node:assert/strict';
import { shortfall } from './demo_account_shortfall.mjs';
const buy = {
  side: 'buy',
  target: 10,
  arrival: 10000,
  mark: 10100,
  fills: [{ qty: 6, price: 10035, close: 10025, fee: 60 }],
};
test('implementation shortfall includes timing, crossing, explicit fees and marked unexecuted opportunity', () => {
  assert.deepEqual(shortfall(buy), {
    filled: 6,
    open: 4,
    gross: 60210,
    fees: 60,
    timing: 150,
    crossing: 60,
    opportunity: 400,
    total: 670,
  });
  const sell = shortfall({
    ...buy,
    side: 'sell',
    fills: [{ qty: 6, price: 10015, close: 10025, fee: 60 }],
  });
  // Ideal proceeds 10×10000 vs actual 6×10015 plus four marked at 10100, less 60 fees.
  assert.deepEqual(
    [sell.timing, sell.crossing, sell.fees, sell.opportunity],
    [-150, 60, 60, -400],
  );
  assert.equal(sell.total, 10 * 10000 - (6 * 10015 + 4 * 10100 - 60));
  assert.equal(sell.opportunity, -400);
  for (const side of ['buy', 'sell']) {
    const r = shortfall({ ...buy, side });
    assert.equal(
      r.total,
      (side === 'buy' ? 1 : -1) * (r.gross + r.open * buy.mark - buy.target * buy.arrival) +
        r.fees,
    );
  }
  assert.equal(shortfall({ ...buy, fills: [] }).fees, 0);
});
test('rejects impossible quantities and non-integer or out-of-domain amounts', () => {
  for (const invalid of [
    { target: 0 },
    { side: 'short' },
    { mark: Infinity },
    { fills: [{ ...buy.fills[0], qty: 11 }] },
    { fills: [{ ...buy.fills[0], price: 1.5 }] },
    { fills: [{ ...buy.fills[0], fee: -1 }] },
  ])
    assert.throws(() => shortfall({ ...buy, ...invalid }));
});
