// Long-run, reproducible accounting audit. A run creates no files or accounts.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  CAPITAL,
  FEE,
  fresh,
  balances,
  place,
  cancel,
  advance,
} from './trading_terminal_exchange.mjs';
import {
  bar,
  book,
  instruments,
  scenarios,
  LAST,
} from '../stock-market/stock_market_tape.mjs';
function generator(seed) {
  let a = seed >>> 0;
  return (n) => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return Math.floor((a * n) / 4294967296);
  };
}
export function audit(sessions = 100, actions = 250) {
  const result = {
    sessions,
    actions: 0,
    accepted: 0,
    rejected: 0,
    fills: 0,
    partial: 0,
    cancelled: 0,
    expired: 0,
  };
  for (let seed = 1; seed <= sessions; seed++) {
    const pick = generator(seed * 71217),
      s = fresh(Object.keys(scenarios)[(seed - 1) % 3]),
      inventory = new Map(),
      used = new Map();
    let cash = BigInt(CAPITAL),
      realised = 0n,
      fees = 0n,
      seen = 0;
    function reconcile() {
      for (const f of s.fills.slice(seen)) {
        const o = s.orders[f.order - 1],
          p = BigInt(f.price),
          q = BigInt(f.qty),
          fee = q * BigInt(FEE),
          lot = inventory.get(f.symbol) ?? { q: 0n, cost: 0n },
          k = [f.t, f.side, f.symbol, f.price].join(':');
        assert.equal(f.id, ++seen);
        assert.ok(f.qty > 0 && Number.isInteger(f.qty) && f.t >= o.t && f.t <= s.t);
        assert.equal(o.symbol, f.symbol);
        assert.equal(o.side, f.side);
        if (o.kind === 'limit')
          assert.ok(o.side === 'buy' ? f.price <= o.limit : f.price >= o.limit);
        const l = book(f.symbol, s.scene, f.t)[f.side === 'buy' ? 'asks' : 'bids'].find(
          (v) => v.price === f.price,
        );
        assert.ok(l);
        const total = (used.get(k) ?? 0) + f.qty;
        used.set(k, total);
        assert.ok(total <= l.qty, 'same-minute fills cannot replenish a level');
        assert.equal(f.fee, Number(fee));
        fees += fee;
        if (f.side === 'buy') {
          cash -= p * q + fee;
          lot.cost += p * q + fee;
          lot.q += q;
          assert.equal(f.realised, 0);
        } else {
          assert.ok(lot.q >= q);
          const release = (lot.cost * q) / lot.q,
            earn = q * p - fee - release;
          cash += p * q - fee;
          lot.q -= q;
          lot.cost -= release;
          realised += earn;
          assert.equal(f.realised, Number(earn));
        }
        inventory.set(f.symbol, lot);
        result.fills++;
      }
      const b = balances(s),
        reserved = new Map();
      let lock = 0,
        mark = 0n,
        cost = 0n;
      for (const o of s.orders) {
        assert.ok(o.remaining >= 0 && o.remaining <= o.qty);
        if (o.status === 'Working' || o.status === 'Partial') {
          assert.equal(o.kind, 'limit');
          assert.ok(o.remaining > 0);
          if (o.side === 'buy') lock += o.remaining * (o.limit + FEE);
          else reserved.set(o.symbol, (reserved.get(o.symbol) ?? 0) + o.remaining);
        }
      }
      assert.equal(b.cash, Number(cash));
      assert.equal(b.fees, Number(fees));
      assert.equal(b.locked, lock);
      assert.equal(b.free, Number(cash) - lock);
      assert.ok(b.free >= 0);
      assert.equal(b.realised, Number(realised));
      for (const [sym, p] of inventory) {
        if (p.q === 0n) {
          assert.equal(p.cost, 0n);
          continue;
        }
        const h = b.holdings.find((h) => h.symbol === sym);
        assert.equal(h.qty, Number(p.q));
        assert.equal(h.cost, Number(p.cost));
        assert.equal(h.free, h.qty - (reserved.get(sym) ?? 0));
        assert.ok(h.free >= 0);
        cost += p.cost;
        mark += p.q * BigInt(bar(sym, s.scene, s.t).c);
      }
      assert.equal(b.equity, Number(cash + mark));
      assert.equal(b.unrealised, Number(mark - cost));
      assert.equal(b.equity - CAPITAL, b.realised + b.unrealised);
      assert.equal(s.trail.at(-1).equity, b.equity);
    }
    for (let i = 0; i < actions; i++) {
      const who = instruments[pick(instruments.length)],
        draw = pick(100),
        side = pick(3) === 0 ? 'sell' : 'buy',
        levels = book(who.symbol, s.scene, s.t, s.used)[side === 'buy' ? 'asks' : 'bids'],
        next = levels[0].price,
        limit = pick(3) !== 0 ? next + (pick(31) - 15) * 5 : null,
        held = s.positions[who.symbol]?.qty ?? 0;
      const qty =
        pick(8) === 0
          ? 1 + pick(10000)
          : side === 'sell' && held && pick(2)
            ? Math.min(10000, held)
            : 1 + pick(levels[0].qty + 130);
      let operation;
      if (draw < 59)
        operation = () =>
          place(s, {
            symbol: who.symbol,
            side,
            qty,
            kind: limit === null ? 'market' : 'limit',
            limit,
          });
      else if (draw < 70) {
        const active = s.orders.filter((o) => ['Working', 'Partial'].includes(o.status));
        const id = active.length ? active[pick(active.length)].id : -1;
        operation = () => cancel(s, id);
      } else {
        const span = [1, 5, 15][pick(3)];
        operation = () => advance(s, span);
      }
      const before = JSON.stringify(s);
      try {
        operation();
        result.accepted++;
      } catch (e) {
        if (
          !/Insufficient available|Not enough unreserved|No executable size|Only a working|Session closed|closing print/.test(
            e.message,
          )
        )
          throw e;
        assert.equal(JSON.stringify(s), before, 'a rejected action must be atomic');
        result.rejected++;
      }
      result.actions++;
      try {
        reconcile();
      } catch (e) {
        throw Error(
          `Audit mismatch in seed ${seed}, step ${i}, minute ${s.t}: ${e.message}`,
          { cause: e },
        );
      }
      // After the close, verify immutable rejection once; use remaining actions to examine a new scenario in another audit run instead of generating meaningless closed orders.
      if (s.t === LAST && i + 1 < actions) {
        assert.throws(
          () =>
            place(s, {
              symbol: who.symbol,
              side: 'buy',
              qty: 1,
              kind: 'market',
              limit: null,
            }),
          /Session closed/,
        );
        break;
      }
    }
    for (const o of s.orders) {
      const done = s.fills.filter((f) => f.order === o.id);
      assert.equal(
        o.qty - o.remaining,
        done.reduce((n, f) => n + f.qty, 0),
      );
      assert.equal(
        o.amount,
        done.reduce((n, f) => n + f.qty * f.price, 0),
      );
      if (o.remaining > 0 && o.remaining < o.qty) result.partial++;
      if (o.status === 'Cancelled') result.cancelled++;
      if (o.status === 'Expired') result.expired++;
    }
  }
  assert.equal(result.accepted + result.rejected, result.actions);
  return result;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const stats = audit();
  assert.ok(
    stats.fills > 1000 &&
      stats.rejected > 1000 &&
      stats.partial > 0 &&
      stats.cancelled > 0 &&
      stats.expired > 0,
  );
  console.log('Seeded replay audit (synthetic commands; no Git or network operations):');
  console.table([stats]);
}
