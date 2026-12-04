import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { repository } from '../signal_school_store.mjs';
test('catalogue and case packs are validated then cached; unknown names never become URL paths', async () => {
  const calls = [],
    repo = repository(async (path) => {
      calls.push(path);
      return readFile(new URL('../' + path, import.meta.url), 'utf8');
    });
  const c = (await repo.courses())[0];
  const rows = await repo.pack(c.id, c.missions[0].id);
  assert.equal(rows.length, 128);
  assert.equal(await repo.pack(c.id, c.missions[0].id), rows);
  const n = calls.length;
  await assert.rejects(repo.pack('../private', '../bad'));
  assert.equal(calls.length, n);
});
