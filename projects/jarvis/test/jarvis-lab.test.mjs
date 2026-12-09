import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { packs, COUNT, SPAN, shardName } from '../lab/jarvis-focus-cases.mjs';
import { record } from '../lab/jarvis-focus-oracle.mjs';
import { catalog, run, verifyReceipt } from '../jarvis-lab.mjs';

test('the workbook checks actual bytes, replays into a new personal desk and rejects a modified receipt', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'jarvis-lab-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const p = packs[0],
    dir = join(root, p.folder);
  mkdirSync(dir);
  for (let j = 0; j < COUNT / SPAN; j++)
    writeFileSync(
      join(dir, shardName(j + 1)),
      Array.from({ length: SPAN }, (_, i) => JSON.stringify(record(p, j * SPAN + i + 1)) + '\n').join(
        '',
      ),
    );
  assert.equal(run(['check', 'J01'], root)[0].cases, 882);
  assert.throws(() => run(['check', '--complete'], root));
  const id = run(['list'], root)[0].worked;
  const demo = run(['replay', id], root);
  assert.equal(demo.commands.at(-1), 'plan 30 minutes');
  const f = run(['frontier', id], root);
  assert.equal(f.length, 7);
  assert.ok(f.every((v, i) => !i || v.points >= f[i - 1].points));
  const doc = run(['receipt', id], root);
  assert.equal(verifyReceipt(catalog(root), doc).reproduced, true);
  assert.throws(() => verifyReceipt(catalog(root), { ...doc, points: 90 }));
  assert.match(run(['sheet', id], root), /Recommended block/);
  assert.throws(() => run(['show', 'J01-0000'], root));
  writeFileSync(join(dir, shardName(1)), '{}\n');
  assert.throws(() => run(['check'], root), /does not reproduce/);
  assert.throws(() => run(['show', 'J01-0001'], root));
});
