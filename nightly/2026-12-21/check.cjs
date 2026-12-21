// A second implementation verifies the actual generated JavaScript and all packed activities.
// No dependencies: run `node check.cjs` beside index.html.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./rules.js');
require('./cards.js');
const { meta, step, calculate } = globalThis.NightGame,
  cards = globalThis.NightCards;
assert.deepEqual(
  meta,
  JSON.parse(fs.readFileSync(path.join(__dirname, 'edition.json'), 'utf8')),
);
assert.ok(cards.length > 0 && cards.length <= 300);
assert.equal(new Set(cards.map((c) => c.title)).size, cards.length);
const seen = new Set();
function distinct(key) {
  const id = JSON.stringify(key);
  assert.ok(!seen.has(id), 'Duplicate activity');
  seen.add(id);
}
if (['planner', 'agenda'].includes(meta.kind)) {
  const round = (n) => Math.floor(n * 1000 + 0.5) / 1000;
  assert.deepEqual(
    calculate(meta.rules.example.values),
    meta.rules.example.expected.map(round),
  );
  for (const v of [[0, 1, 1], [1, 2.5, 3], [1, 2, 10001], []])
    assert.throws(() => calculate(v), RangeError);
  if (meta.kind === 'agenda') {
    for (const v of [
      [1, 3, 5],
      [2, 7, 1],
      [1, 10000, 10000],
    ]) {
      let clock = 0,
        waiting = 0;
      const rows = globalThis.NightGame.timeline(v);
      assert.equal(rows.length, meta.rules.rounds.length);
      meta.rules.rounds.forEach((r, i) => {
        const left = clock + v[1] * r.you.length,
          right = clock + v[2] * r.partner.length;
        assert.equal(rows[i].start, clock);
        assert.equal(rows[i].meet, Math.max(left, right));
        clock = Math.max(left, right) + v[0];
        waiting += Math.abs(left - right);
        assert.equal(rows[i].end, clock);
      });
      assert.deepEqual(calculate(v), [clock, waiting]);
    }
  }
  for (const c of cards) {
    distinct(c.options);
    assert.equal(c.options.length, 3);
    for (const row of c.options) assert.equal(new Set(row).size, 3);
    const solutions = [],
      matches = [0, 0];
    for (const a of c.options[0])
      for (const b of c.options[1])
        for (const d of c.options[2]) {
          const actual = calculate([a, b, d]);
          actual.forEach((n, i) => {
            if (n === c.target[i]) matches[i]++;
          });
          if (actual.every((v, i) => v === c.target[i])) solutions.push([a, b, d]);
        }
    assert.ok(
      matches.every((n) => n > 1),
      'Each partner must need the other clue',
    );
    assert.deepEqual(solutions, [c.answer], 'Clues must identify exactly one plan');
  }
} else if (meta.kind === 'lantern') {
  const best = new Map([[0, 0]]);
  for (let i = 0; i < 12; i++) {
    const mask = meta.rules.moves[i];
    assert.equal(step(0, i), mask);
    for (const [s, depth] of [...best]) {
      const next = step(s, i);
      assert.equal(next, s ^ mask);
      assert.ok(!best.has(next));
      best.set(next, depth + 1);
    }
  }
  assert.equal(best.size, 4096, 'Switches must span every constellation');
  for (const c of cards) {
    distinct(c.goal);
    assert.equal(c.answer.reduce(stepButton, 0), c.goal);
    assert.equal(best.get(c.goal), c.answer.length);
    assert.ok(c.answer.length >= 3);
  }
} else {
  assert.equal(meta.kind, 'ribbon');
  const goal = 'ABCDEFG',
    d = new Map([[goal, 0]]),
    queue = [goal];
  for (let i = 0; i < queue.length; i++)
    for (let k = 0; k < meta.rules.moves.length; k++) {
      const x = queue[i],
        y = [];
      meta.rules.moves[k].forEach((src, dst) => {
        y[src] = x[dst];
      });
      const prev = y.join('');
      assert.equal(step(prev, k), x);
      if (!d.has(prev)) {
        d.set(prev, d.get(x) + 1);
        queue.push(prev);
      }
    }
  assert.ok(d.size >= 2500);
  for (const c of cards) {
    distinct(c.start);
    assert.equal(c.answer.reduce(stepButton, c.start), goal);
    assert.equal(c.answer.length, d.get(c.start));
    assert.ok(c.answer.length >= 3);
  }
}
function stepButton(s, k) {
  return step(s, k);
}
console.log(
  `Checked ${meta.name}: ${cards.length} distinct, solvable activities and the compiled ${meta.kind} rules.`,
);
