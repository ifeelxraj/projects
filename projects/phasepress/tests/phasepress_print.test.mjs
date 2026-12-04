import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { print } from '../phasepress_print.mjs';
import { decode, LIMIT } from '../phasepress_exchange.mjs';
import { site } from '../phasepress_render.mjs';
test('CLI samples can be checked, briefed and printed exactly as in the studio without overwriting a file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'phasepress-'));
  try {
    const src = join(dir, 'project.json'),
      out = join(dir, 'site.html'),
      sample = await print(['sample', 'strata']);
    assert.match(await print(['list']), /strata/);
    await writeFile(src, sample);
    assert.match(await print(['check', src]), /3 section/);
    assert.ok((await print(['brief', src, 'Field edition'])).includes('Field edition'));
    await print(['export', src, out]);
    const html = await readFile(out, 'utf8');
    assert.equal(html, site(decode(sample)));
    assert.match(html, /<a href="#scene-3">/);
    await assert.rejects(print(['export', src, out]), { code: 'EEXIST' });
    await assert.rejects(print(['export', src, src]));
    await writeFile(src, 'x'.repeat(LIMIT + 1));
    await assert.rejects(print(['check', src]), /64 KiB/);
    await assert.rejects(print(['bogus']), /Usage/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
