import test from 'node:test';
import assert from 'node:assert/strict';
import { command, lookup } from '../signal_school_cli.mjs';
test('CLI hands out a blind drill then scores the actual corpus; invalid IDs cannot become paths', async () => {
  const id = 'motion.press.077',
    s = await lookup(id),
    d = await command(['drill', id]);
  assert.equal(d.gates.length, 7);
  assert.equal(d.actual, undefined);
  assert.equal(d.expect, undefined);
  const g = await command(['grade', id, ...s.row.expect]);
  assert.deepEqual(g.missed, []);
  assert.deepEqual(g.extra, []);
  assert.equal((await command(['courses'])).length, 12);
  assert.equal((await command(['transfer', id, 'film'])).brief, 'Screening announcement');
  await assert.rejects(command(['grade', id, 'imaginary']));
  await assert.rejects(command(['drill', '../hidden']));
});
