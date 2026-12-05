// Attribute an intended purchase or sale against an arrival close. Values are signed paise:
// positive = worse for the intended side. An unfilled share is marked, not traded or charged a fee.
const whole = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;
export function shortfall({ side, target, arrival, mark, fills }) {
  if (
    !['buy', 'sell'].includes(side) ||
    !whole(target, 1, 10000) ||
    ![arrival, mark].every((x) => whole(x, 1, 100000000)) ||
    !Array.isArray(fills) ||
    fills.length > target
  )
    throw RangeError('Use a bounded target, positive integer marks and valid paper fills.');
  const sign = side === 'buy' ? 1 : -1;
  let filled = 0,
    gross = 0,
    timing = 0,
    crossing = 0,
    fees = 0;
  for (const f of fills) {
    if (
      !f ||
      !whole(f.qty, 1, target - filled) ||
      ![f.price, f.close].every((x) => whole(x, 1, 100000000)) ||
      !whole(f.fee, 0, f.qty * 10000)
    )
      throw RangeError('Fill quantity, prices or fee exceed the intended paper trade.');
    filled += f.qty;
    gross += f.price * f.qty;
    fees += f.fee;
    timing += sign * (f.close - arrival) * f.qty;
    crossing += sign * (f.price - f.close) * f.qty;
  }
  const open = target - filled,
    opportunity = sign * (mark - arrival) * open || 0,
    total = timing + crossing + fees + opportunity;
  return { filled, open, gross, fees, timing, crossing, opportunity, total };
}
