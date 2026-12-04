import test from 'node:test';
import assert from 'node:assert/strict';
import { ledger } from '../signal_school_journal.mjs';
test('explicit summaries replace one case, corrupt journals are not overwritten and inaccessible storage is recoverable', () => {
  let mem = null;
  const l = ledger(() => ({
    getItem: () => mem,
    setItem: (_, s) => (mem = s),
    removeItem: () => (mem = null),
  }));
  assert.deepEqual(l.read(), []);
  const id = 'motion.poster.012';
  l.save({ id, missed: ['a'], extra: [] });
  l.save({ id, missed: [], extra: [] });
  assert.deepEqual(l.read(), [{ id, missed: 0, extra: 0 }]);
  mem = 'broken';
  assert.throws(() => l.save({ id, missed: [], extra: [] }), /not overwritten/);
  assert.equal(mem, 'broken');
  l.clear();
  assert.equal(mem, null);
  assert.throws(
    () =>
      ledger(() => {
        throw Error();
      }).read(),
    /unavailable/,
  );
});
