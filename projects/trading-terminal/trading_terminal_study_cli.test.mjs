import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { studyCommand, verifyReceipt } from './trading_terminal_study_cli.mjs';
import { StudyService } from './trading_terminal_study_service.mjs';
import { studyReceipt } from './public/shared/tapehouse_study_receipt.mjs';
test('verify a saved edited cash-flow receipt with no network or running desk; reject false result, path and baseline', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'tapehouse-receipt-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const file = join(temp, 'receipt.json'),
    v = await new StudyService().evaluate('U-0113', { flow: -12500 }),
    r = studyReceipt(v);
  await writeFile(file, JSON.stringify(r));
  const got = JSON.parse(await studyCommand(['verify', file]));
  assert.equal(got.reproduced, true);
  assert.equal(got.mode, 'what-if');
  assert.deepEqual(got.scores, v.report.scores);
  for (const mutate of [
    (x) => x.observed.scores.twr++,
    (x) => x.baseline.inputs.at++,
    (x) => (x.replay.path = '/not-a-compare-path'),
    (x) => x.replay.body.inputs.flow++,
    (x) => (x.mode = 'reference'),
  ]) {
    const bad = JSON.parse(JSON.stringify(r));
    mutate(bad);
    await assert.rejects(verifyReceipt(bad));
  }
  await writeFile(file, ' '.repeat(65537));
  await assert.rejects(studyCommand(['verify', file]), /64 KiB/);
});
test('export an untouched reference as a receipt or a row-complete CSV; unknown action does not write', async () => {
  const r = JSON.parse(await studyCommand(['receipt', 'B-0001']));
  assert.equal((await verifyReceipt(r)).mode, 'reference');
  const csv = await studyCommand(['csv', 'C-1260']);
  assert.equal(csv.trimEnd().split('\r\n').length, 29);
  await assert.rejects(studyCommand(['send', 'B-0001']));
});
