import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../jarvis-cli.mjs', import.meta.url));
test('terminal processes sequential commands and exits without writing a workspace', () => {
  const r = spawnSync(process.execPath, [cli], {
    encoding: 'utf8',
    input: 'add task File report | 15m | high\nplan 15m\ndone T01\nbrief me\n/exit\n',
  });
  assert.equal(r.status, 0);
  assert.equal(r.stderr, '');
  assert.match(r.stdout, /Added T01/);
  assert.match(r.stdout, /15 of 15 minutes/);
  assert.match(r.stdout, /0 open tasks/);
});
