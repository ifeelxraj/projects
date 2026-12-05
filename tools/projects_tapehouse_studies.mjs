// Compile or verify scenario data only. Never creates Git history, places a trade, or writes into an existing output directory.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {
  studyList,
  studyAt,
  span,
  validateInputs,
} from '../projects/trading-terminal/trading_terminal_studies.mjs';
const [mode, key, output] = process.argv.slice(2);
if (!['write', 'check'].includes(mode) || (mode === 'write' && !output))
  throw Error('Use check [all|study] [root] or write STUDY NEW_ROOT');
const root = output ? resolve(output) : fileURLToPath(new URL('../', import.meta.url)),
  books = !key || key === 'all' ? studyList : studyList.filter((s) => s.key === key);
assert.ok(books.length);
if (mode === 'write') await mkdir(root);
const result = [];
for (const s of books) {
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
    if (lines.length !== span) continue;
    const path = studyAt(c.id).relative,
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
  result.push({
    key: s.key,
    observations: n,
    shards: names.length,
    sha256: digest.digest('hex'),
  });
}
console.log(JSON.stringify(result, null, 2));
