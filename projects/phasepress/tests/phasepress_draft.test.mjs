import test from 'node:test';
import assert from 'node:assert/strict';
import { shelf, address } from '../phasepress_draft.mjs';
import { fresh } from '../phasepress_project.mjs';
test('saving is explicit, round trips and does not overwrite an unreadable prior draft', () => {
  const mem = new Map(),
    s = shelf(() => ({
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => mem.set(k, v),
      removeItem: (k) => mem.delete(k),
    })),
    doc = fresh();
  assert.equal(s.read(), null);
  s.save(doc);
  assert.deepEqual(s.read(), doc);
  mem.set(address, 'damaged');
  assert.throws(() => s.save(doc), /not overwritten/);
  assert.equal(mem.get(address), 'damaged');
  s.clear();
  assert.equal(s.read(), null);
});
test('blocked or full device storage does not pretend persistence succeeded', () => {
  assert.throws(
    () =>
      shelf(() => {
        throw Error();
      }).read(),
    /Cannot read/,
  );
  assert.throws(
    () =>
      shelf(() => ({
        getItem: () => null,
        setItem: () => {
          throw Error();
        },
      })).save(fresh()),
    /Could not save/,
  );
});
