import test from 'node:test';
import assert from 'node:assert/strict';
import { tickets } from '../counterpart-cafe/counterpart_cafe_tickets.mjs';
import { venues } from '../counterpart-cafe/counterpart_cafe_menus.mjs';
import {
  forPartner,
  readSlip,
  lookup,
  possibles,
  score,
  totals,
} from '../counterpart-cafe/counterpart_cafe_orders.mjs';
test('independent enumeration proves a unique order, never a unique single-slip answer, for each service', () => {
  assert.equal(new Set(tickets.map((t) => t.id)).size, tickets.length);
  const used = new Set();
  for (const ticket of tickets) {
    const d = lookup(ticket.id),
      k = readSlip(forPartner(d));
    assert.equal(k.role, 'kitchen');
    assert.deepEqual(readSlip(forPartner(k)), d);
    const menu = venues[ticket.venue].menu,
      all = [],
      sides = [[], []];
    assert.equal(menu.length, 3);
    assert.deepEqual(
      menu.map((g) => g.length),
      [4, 4, 4],
    );
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        for (let h = 0; h < 4; h++) {
          const picks = [i, j, h],
            items = [menu[0][i], menu[1][j], menu[2][h]],
            match = [1, 2].map(
              (n) => items.reduce((s, a) => s + a[n], 0) === ticket.seals[n - 1],
            );
          for (const n of [0, 1]) if (match[n]) sides[n].push(picks);
          if (match.every(Boolean)) all.push(picks);
        }
    assert.equal(all.length, 1);
    assert.equal(score(d, all[0]), 'served');
    assert.deepEqual(sides, [possibles(d), possibles(k)]);
    for (const opts of sides) {
      assert.ok(opts.length >= 3);
      for (const i of [0, 1, 2]) assert.ok(new Set(opts.map((o) => o[i])).size >= 2);
    }
    const code = ticket.venue + '.' + all[0].join('');
    assert.ok(!used.has(code));
    used.add(code);
  }
});
test('malformed or invented service slips and incomplete dishes are rejected', () => {
  const d = lookup(tickets[0].id);
  for (const c of ['c1.unknown.counter', forPartner(d) + '!', 'c1.test.host'])
    assert.throws(() => readSlip(c));
  for (const p of [[0, 0, 4], ['1', 0, 0], [], [-1, 0, 0]])
    assert.throws(() => totals(d.venue.menu, p));
});
