import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, chapters } from '../halfway-home/halfway_home_atlas.mjs';
import { menu, find, pace } from '../halfway-home/halfway_home_finder.mjs';
test('each of twelve lines has eight routes at each pace; every spoken code selects its own pair', () => {
  assert.equal(chapters.length, 12);
  for (const key of chapters) {
    assert.equal(menu(key).length, 24);
    for (const band of ['short', 'medium', 'long']) {
      const m = menu(key, band);
      assert.equal(m.length, 8);
      assert.ok(m.every((r) => pace(r) === band));
    }
  }
  for (const r of routes)
    assert.equal(find(r.key.toUpperCase() + ' ' + Number(r.serial)), r);
  for (const x of ['night 00', 'alias-01', 'night 123', null, 'Ω'])
    assert.throws(() => find(x));
});
