import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, tour } from '../signal_school_capstone.mjs';
import { lookup } from '../signal_school_cli.mjs';
test('the full route reaches every real course and only an exact review of the active stop advances it', async () => {
  const t = tour('all'),
    lanes = new Set();
  assert.equal(t.length, 12);
  for (let i = 0; i < 12; i++) {
    const id = t.step().stop[0],
      st = await lookup(id);
    lanes.add(st.c.id);
    t.grade({ id, missed: ['x'], extra: [] });
    assert.throws(() => t.next());
    t.grade({ id, missed: [], extra: [] });
    t.next();
  }
  assert.equal(lanes.size, 12);
  assert.ok(t.step().done);
  assert.throws(() => tour('not-a-route'));
});
