import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, locate, codeAt } from './public/shared/tapehouse_books.mjs';
test('bounded IDs resolve to one of 78 fixed-size shards per project', () => {
  for (const b of BOOKS)
    for (const [n, line, part] of [
      [1, 0, 1],
      [80, 79, 1],
      [81, 0, 2],
      [6240, 79, 78],
    ]) {
      const l = locate(codeAt(b, n));
      assert.equal(l.line, line);
      assert.equal(
        l.path,
        `projects/${b.slug}/practice/${b.stem}_${String(part).padStart(3, '0')}.jsonl`,
      );
    }
  for (const invalid of ['F-0', 'A-0000', 'T-6241', 'M-0001/', 'F-12345', null])
    assert.throws(() => locate(invalid));
});
