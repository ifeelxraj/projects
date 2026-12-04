import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locate, PER_SHARD } from './public/shared/tapehouse_books.mjs';
export class FieldbookStore {
  constructor(root = fileURLToPath(new URL('../../', import.meta.url))) {
    this.root = root;
    this.cache = new Map();
  }
  async get(id) {
    const l = locate(id);
    let rows = this.cache.get(l.path);
    if (!rows) {
      try {
        const source = await readFile(join(this.root, l.path), 'utf8');
        if (source.length > 256000 || !source.endsWith('\n')) throw Error();
        rows = source
          .trimEnd()
          .split('\n')
          .map((s) => JSON.parse(s));
        if (
          rows.length !== PER_SHARD ||
          rows.some((r, i) => {
            const v = locate(r.id);
            return v.line !== i || v.path !== l.path || !r.expected;
          })
        )
          throw Error();
      } catch {
        const e = Error('Practice shard unavailable; rebuild it from the checked source.');
        e.status = 503;
        throw e;
      }
      if (this.cache.size >= 12) this.cache.delete(this.cache.keys().next().value);
    } else this.cache.delete(l.path);
    this.cache.set(l.path, rows);
    return rows[l.line];
  }
}
