import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join, dirname, basename } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {
  studyLocation,
  span,
  validateInputs,
} from '../projects/trading-terminal/trading_terminal_studies.mjs';
export async function compileStudy(s, root, mode) {
  assert.ok(mode === 'check' || mode === 'write');
  const digest = createHash('sha256'),
    seen = new Set(),
    names = [];
  let n = 0,
    lines = [];
  for (const c of s.make()) {
    assert.equal(c.id, s.prefix + '-' + String(++n).padStart(4, '0'));
    const v = JSON.stringify(validateInputs(s, c.inputs));
    assert.ok(!seen.has(v), 'duplicate financial experiment');
    seen.add(v);
    s.check(c);
    lines.push(JSON.stringify(c));
    if (lines.length !== span && n !== s.count) continue;
    const path = studyLocation(s, n).relative,
      dest = join(root, path),
      text = lines.join('\n') + '\n';
    if (mode === 'write') {
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, text, { flag: 'wx' });
    } else
      assert.ok((await readFile(dest, 'utf8')) === text, 'Study material changed: ' + path);
    digest.update(path + '\0' + text);
    names.push(basename(path));
    lines = [];
  }
  assert.equal(n, s.count);
  assert.equal(lines.length, 0);
  assert.deepEqual(
    (await readdir(join(root, 'projects', s.slug, 'studies', s.key))).sort(),
    names,
  );
  return {
    key: s.key,
    observations: n,
    shards: names.length,
    sha256: digest.digest('hex'),
  };
}
