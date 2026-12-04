import {
  START,
  LAST,
  TICK,
  instrument,
  book,
  bar,
  scenarios,
  time,
} from '../stock-market/stock_market_tape.mjs';
export const CAPITAL = 100_000_000,
  FEE = 10; // paise: ₹10 lakh starting cash, ₹0.10 per executed share.
export const working = (o) =>
  o.remaining > 0 && (o.status === 'Working' || o.status === 'Partial');
export function fresh(scene = 'rotation') {
  if (typeof scene !== 'string' || !Object.hasOwn(scenarios, scene))
    throw Error('Choose a listed scenario.');
  return {
    scene,
    t: START,
    cash: CAPITAL,
    realised: 0,
    fees: 0,
    positions: {},
    orders: [],
    fills: [],
    used: {},
    trail: [{ t: START, equity: CAPITAL }],
  };
}
export function balances(s) {
  let locked = 0,
    value = 0,
    basis = 0;
  const reserved = {};
  for (const o of s.orders.filter(working)) {
    if (o.side === 'buy') locked += o.remaining * (o.limit + FEE);
    else reserved[o.symbol] = (reserved[o.symbol] ?? 0) + o.remaining;
  }
  const holdings = Object.entries(s.positions)
    .filter(([, p]) => p.qty > 0)
    .map(([symbol, p]) => {
      const mark = bar(symbol, s.scene, s.t).c,
        current = mark * p.qty;
      value += current;
      basis += p.cost;
      return {
        symbol,
        qty: p.qty,
        free: p.qty - (reserved[symbol] ?? 0),
        cost: p.cost,
        average: Math.round(p.cost / p.qty),
        mark,
        value: current,
        unrealised: current - p.cost,
      };
    });
  return {
    cash: s.cash,
    locked,
    free: s.cash - locked,
    value,
    equity: s.cash + value,
    realised: s.realised,
    unrealised: value - basis,
    fees: s.fees,
    holdings,
  };
}
function mark(s) {
  const point = { t: s.t, equity: balances(s).equity };
  if (s.trail.at(-1)?.t === s.t) s.trail[s.trail.length - 1] = point;
  else s.trail.push(point);
}
export function validateOrder(o) {
  if (
    !o ||
    Object.keys(o).length !== 5 ||
    !['symbol', 'side', 'kind', 'qty', 'limit'].every((k) => Object.hasOwn(o, k))
  )
    throw Error('Use symbol, side, kind, quantity and limit.');
  instrument(o.symbol);
  if (
    !['buy', 'sell'].includes(o.side) ||
    !['market', 'limit'].includes(o.kind) ||
    !Number.isInteger(o.qty) ||
    o.qty < 1 ||
    o.qty > 10000
  )
    throw Error('Choose a side and 1–10,000 whole shares.');
  if (
    o.kind === 'limit'
      ? !Number.isSafeInteger(o.limit) ||
        o.limit < TICK ||
        o.limit > 100_000_000 ||
        o.limit % TICK !== 0
      : o.limit !== null
  )
    throw Error('A limit price must be on the ₹0.05 grid; market orders have no limit.');
  return { ...o };
}
function cuts(s, o) {
  const depth = book(o.symbol, s.scene, s.t, s.used),
    levels = o.side === 'buy' ? depth.asks : depth.bids;
  let left = o.remaining;
  const parts = [];
  for (const l of levels) {
    if (
      !left ||
      (o.kind === 'limit' && (o.side === 'buy' ? l.price > o.limit : l.price < o.limit))
    )
      break;
    const qty = Math.min(l.qty, left);
    if (qty) {
      parts.push({ ...l, qty });
      left -= qty;
    }
  }
  return parts;
}
function fill(s, o) {
  for (const l of cuts(s, o)) {
    const { price, qty } = l,
      gross = price * qty,
      fee = FEE * qty,
      p = s.positions[o.symbol] ?? { qty: 0, cost: 0 };
    let realised = 0;
    if (o.side === 'buy') {
      s.cash -= gross + fee;
      p.cost += gross + fee;
      p.qty += qty;
    } else {
      const allocated = qty === p.qty ? p.cost : Math.floor((p.cost * qty) / p.qty);
      s.cash += gross - fee;
      p.cost -= allocated;
      p.qty -= qty;
      realised = gross - fee - allocated;
      s.realised += realised;
    }
    s.positions[o.symbol] = p;
    s.used[l.key] = (s.used[l.key] ?? 0) + qty;
    o.remaining -= qty;
    o.amount += gross;
    s.fees += fee;
    s.fills.push({
      id: s.fills.length + 1,
      order: o.id,
      t: s.t,
      symbol: o.symbol,
      side: o.side,
      price,
      qty,
      fee,
      realised,
    });
  }
  o.status = !o.remaining
    ? 'Filled'
    : o.kind === 'market'
      ? 'IOC cancelled'
      : o.remaining < o.qty
        ? 'Partial'
        : 'Working';
}
export function place(s, draft) {
  const input = validateOrder(draft);
  if (s.t === LAST) throw Error('Session closed. Start another practice session.');
  if (s.orders.length >= 300)
    throw Error('300 orders in this session. Start a fresh session to continue.');
  const o = {
      ...input,
      id: s.orders.length + 1,
      t: s.t,
      remaining: input.qty,
      amount: 0,
      status: 'New',
    },
    a = balances(s);
  if (
    o.side === 'sell' &&
    o.qty > (a.holdings.find((p) => p.symbol === o.symbol)?.free ?? 0)
  )
    throw Error('Not enough unreserved shares. This is a cash-only desk.');
  const parts = cuts(s, o);
  if (o.kind === 'market' && !parts.length)
    throw Error('No executable size left. Advance the replay.');
  if (o.side === 'buy') {
    const needed =
      o.kind === 'limit'
        ? o.qty * (o.limit + FEE)
        : parts.reduce((n, l) => n + l.qty * (l.price + FEE), 0);
    if (needed > a.free)
      throw Error('Insufficient available paper cash including the fee.');
  }
  s.orders.push(o);
  fill(s, o);
  mark(s);
  return o;
}
export function cancel(s, id) {
  const o = s.orders.find((x) => x.id === id);
  if (!o || !working(o)) throw Error('Only a working order can be cancelled.');
  o.status = 'Cancelled';
}
export function advance(s, n) {
  if (![1, 5, 15].includes(n)) throw Error('Advance 1, 5 or 15 minutes.');
  if (s.t === LAST) throw Error('Replay has reached the closing print.');
  const stop = Math.min(LAST, s.t + n);
  while (s.t < stop) {
    s.t++;
    s.used = {};
    const queued = s.orders
      .filter(working)
      .sort(
        (a, b) =>
          a.symbol.localeCompare(b.symbol) ||
          a.side.localeCompare(b.side) ||
          (a.side === 'buy' ? b.limit - a.limit : a.limit - b.limit) ||
          a.id - b.id,
      );
    for (const o of queued) {
      fill(s, o);
      if (s.t === LAST && working(o)) o.status = 'Expired';
    }
    mark(s);
  }
  return s.t;
}
export function fillsCSV(s) {
  return (
    [
      'Fill,Order,Time IST,Symbol,Side,Shares,Price INR,Fee INR,Realised INR',
      ...s.fills.map((f) =>
        [
          f.id,
          f.order,
          time(f.t),
          f.symbol,
          f.side,
          f.qty,
          (f.price / 100).toFixed(2),
          (f.fee / 100).toFixed(2),
          (f.realised / 100).toFixed(2),
        ].join(','),
      ),
    ].join('\r\n') + '\r\n'
  );
}
