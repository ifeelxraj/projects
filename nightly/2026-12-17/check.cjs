// Independent verifier for real emitted case files. No network, API credentials or test driver.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
require('./rules.js');
require('./cards.js');
const { meta, inspect, policy } = globalThis.NightGame,
  cards = globalThis.NightCards;
assert.deepEqual(
  meta,
  JSON.parse(fs.readFileSync(path.join(__dirname, 'edition.json'), 'utf8')),
);
assert.equal(meta.format, 2);
assert.ok(policy);
assert.ok(cards.length >= 1 && cards.length <= 300);
assert.equal(new Set(cards.map((c) => c.title)).size, cards.length);
const examples = new Set();
for (const value of [null, [], {}, 'bad']) assert.equal(inspect(value).ok, false);
for (const card of cards) {
  assert.equal(card.records.length, 3);
  assert.equal(card.witness.length, 3);
  assert.equal(new Set(card.witness).size, 3);
  const solved = [];
  card.records.forEach((d, i) => {
    const report = inspect(d);
    if (report.ok) solved.push(i);
    if (i === card.answer) {
      assert.equal(card.witness[i], null);
      assert.ok(report.ok, JSON.stringify(report));
    } else
      assert.ok(
        report.checks.some((c) => c.id === card.witness[i] && !c.pass),
        `Missing independent failure witness ${card.witness[i]}`,
      );
  });
  assert.deepEqual(solved, [card.answer]);
  const input = JSON.stringify(card.records[card.answer]);
  assert.ok(!examples.has(input), 'Repeated correct record');
  examples.add(input);
}
console.log(
  `Checked ${meta.name}: ${cards.length} distinct ${meta.label} cases, one accepted record and two evidenced near misses per case.`,
);
