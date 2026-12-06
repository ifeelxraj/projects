import test from 'node:test';
import assert from 'node:assert/strict';
import { studyAt, StudyStore, validateInputs } from './trading_terminal_studies.mjs';
test('a bounded lookup selects one reviewed shard, never a caller-supplied path', async () => {
  const { s, relative, offset } = studyAt('D-0840');
  assert.equal(relative, 'projects/finance/studies/payoff/finance_payoff_021.jsonl');
  assert.equal(offset, 39);
  for (const id of ['D-0000', 'D-0841', 'd-0001', 'D-0001/..', 'A-0002', false])
    assert.throws(() => studyAt(id));
  assert.throws(() =>
    validateInputs(s, { profile: 'workshop', extra: '0', windfall: 0, month: 1 }),
  );
  await assert.rejects(new StudyStore('/absent-study-root').get('D-0001'), { status: 503 });
});

test('a partial final shard is neither padded with fake studies nor silently truncated', async (t) => {
  const { mkdtemp, rm, readFile, appendFile } = await import('node:fs/promises'),
    { join } = await import('node:path'),
    { tmpdir } = await import('node:os'),
    { studyLocation } = await import('./trading_terminal_studies.mjs'),
    { compileStudy } = await import('../../tools/projects_tapehouse_study_io.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'tapehouse-final-shard-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const s = {
    key: 'probe',
    slug: 'finance',
    stem: 'finance_probe',
    prefix: 'Q',
    count: 41,
    fields: [{ key: 'units', min: 1, max: 41 }],
    *make() {
      for (let i = 1; i <= 41; i++)
        yield {
          id: 'Q-' + String(i).padStart(4, '0'),
          inputs: { units: i },
          expected: { paise: 100 * i },
        };
    },
    check(c) {
      assert.equal(c.expected.paise, 100 * c.inputs.units);
    },
  };
  const x = await compileStudy(s, dir, 'write');
  assert.deepEqual(await compileStudy(s, dir, 'check'), x);
  const last = studyLocation(s, 41),
    dest = join(dir, last.relative);
  assert.equal(last.rows, 1);
  assert.equal(last.offset, 0);
  assert.equal(x.shards, 2);
  assert.equal((await readFile(dest, 'utf8')).trimEnd().split('\n').length, 1);
  assert.throws(() => studyLocation(s, 42));
  await appendFile(dest, '{}\n');
  await assert.rejects(compileStudy(s, dir, 'check'));
});
