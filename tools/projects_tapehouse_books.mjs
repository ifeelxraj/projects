// Rebuild the synthetic books from source and independent checkers. Never makes commits or contacts a service.
import assert from 'node:assert/strict';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import {
  BOOKS,
  PER_BOOK,
  PER_SHARD,
  codeAt,
  locate,
} from '../projects/trading-terminal/public/shared/tapehouse_books.mjs';
import { reserveCases, checkReserve } from '../projects/finance/finance_reserve_cases.mjs';
import {
  windowCases,
  checkWindow,
} from '../projects/stock-market/stock_market_window_cases.mjs';
import {
  ladderCases,
  checkLadder,
} from '../projects/trading-terminal/trading_terminal_ladder_cases.mjs';
import {
  lotCases,
  checkLot,
} from '../projects/free-demo-account/demo_account_lot_cases.mjs';
const makers = [
    [reserveCases, checkReserve],
    [windowCases, checkWindow],
    [ladderCases, checkLadder],
    [lotCases, checkLot],
  ],
  repo = fileURLToPath(new URL('../', import.meta.url));
export async function books(mode, root = repo) {
  if (!['write', 'check'].includes(mode))
    throw Error('Choose write NEW_DIRECTORY or check [DIRECTORY].');
  root = resolve(root);
  if (mode === 'write') await mkdir(root);
  const digest = createHash('sha256'),
    counts = {};
  let total = 0,
    bytes = 0,
    shards = 0;
  for (const [j, b] of BOOKS.entries()) {
    const [make, check] = makers[j],
      inputs = new Set(),
      names = [];
    let n = 0,
      lines = [];
    for (const c of make()) {
      check(c);
      assert.equal(c.id, codeAt(b, ++n));
      const { id, expected, ...fields } = c,
        key = JSON.stringify(fields);
      assert.ok(!inputs.has(key), 'duplicate exercise inputs');
      inputs.add(key);
      lines.push(JSON.stringify(c));
      if (lines.length !== PER_SHARD) continue;
      const { path } = locate(id),
        dst = join(root, path),
        text = lines.join('\n') + '\n';
      if (mode === 'write') {
        await mkdir(dirname(dst), { recursive: true });
        await writeFile(dst, text, { flag: 'wx' });
      } else
        assert.ok(
          (await readFile(dst, 'utf8')) === text,
          `Stored practice data differs: ${path}`,
        );
      digest.update(path + '\0' + text);
      names.push(basename(path));
      bytes += Buffer.byteLength(text);
      shards++;
      lines = [];
    }
    assert.equal(lines.length, 0);
    assert.equal(n, PER_BOOK);
    assert.deepEqual(
      (await readdir(join(root, 'projects', b.slug, 'practice'))).sort(),
      names,
    );
    counts[b.slug] = n;
    total += n;
  }
  return { counts, records: total, shards, bytes, sha256: digest.digest('hex') };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv[2] === 'write' && !process.argv[3])
    throw Error('Choose a new output directory, never a live source tree.');
  console.log(JSON.stringify(await books(process.argv[2], process.argv[3]), null, 2));
}
