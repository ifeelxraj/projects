import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './trading_terminal_practice_cli.mjs';
test('console uses the stored case and the exact same grading contract as HTTP', async () => {
  assert.equal(JSON.parse(await run(['list', '--json'])).length, 4);
  assert.match(await run(['show', 'T-0005']), /BUY 239 VYRA/);
  assert.match(await run(['grade', 'T-0005', 'Partial']), /^T-0005 · Correct/);
  assert.equal(JSON.parse(await run(['grade', 'A-0002', '-2.75', '--json'])).correct, true);
  assert.equal(JSON.parse(await run(['reveal', 'A-0002', '--json'])).correct, null);
  await assert.rejects(run(['grade', 'A-0002']));
});
