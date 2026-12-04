import test from 'node:test';
import assert from 'node:assert/strict';
import { repository } from '../signal_school_store.mjs';
import { readFile } from 'node:fs/promises';
import { indexPack } from '../signal_school_coverage.mjs';
test('each of the 21 pairs appears exactly 32 times in each orientation in the gallery corpus', async () => {
  const db = repository((p) => readFile(new URL('../' + p, import.meta.url), 'utf8')),
    c = (await db.courses())[0],
    m = c.missions[0],
    idx = indexPack(c, m, await db.pack(c.id, m.id));
  assert.equal(idx.profiles, 128);
  for (let a = 0; a < 7; a++)
    for (let b = 0; b < 7; b++)
      if (a !== b) assert.equal(idx.match(1 << a, 1 << b).length, 32);
  assert.throws(() => idx.match(1, 1));
});
