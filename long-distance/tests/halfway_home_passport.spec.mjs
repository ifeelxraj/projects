import test from 'node:test';
import assert from 'node:assert/strict';
import { passport } from '../halfway-home/halfway_home_passport.mjs';
import { routes } from '../halfway-home/halfway_home_atlas.mjs';
test('explicit arrivals alone are stored once, independently of the other device', () => {
  const mem = new Map(),
    storage = () => ({
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => mem.set(k, v),
      removeItem: (k) => mem.delete(k),
    }),
    p = passport(storage),
    r = routes[0];
  assert.deepEqual(p.read(), []);
  assert.throws(() => p.stamp(r, r.start));
  assert.equal(mem.size, 0);
  p.stamp(r, r.goal);
  assert.deepEqual(p.stamp(r, r.goal), [r.id]);
  assert.deepEqual(JSON.parse([...mem.values()][0]), { version: 1, value: [r.id] });
  mem.set([...mem.keys()][0], 'damaged');
  assert.throws(() => p.read(), /not been overwritten/);
  assert.throws(() => p.stamp(r, r.goal));
  assert.equal([...mem.values()][0], 'damaged');
  p.erase();
  assert.deepEqual(p.read(), []);
});
test('blocked writes are reported instead of pretending an arrival was saved', () => {
  const r = routes[1],
    p = passport(() => ({
      getItem: () => null,
      setItem: () => {
        throw Error();
      },
    }));
  assert.throws(() => p.stamp(r, r.goal), /could not save/);
});
