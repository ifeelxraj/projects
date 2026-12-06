// The write command requires a NEW output directory. Neither mode touches Git or a demo account.
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { studyList } from '../projects/trading-terminal/trading_terminal_studies.mjs';
import { compileStudy } from './projects_tapehouse_study_io.mjs';
const [mode, key, output] = process.argv.slice(2);
if (!['write', 'check'].includes(mode) || (mode === 'write' && !output))
  throw Error('Use check [all|study] [root] or write STUDY NEW_ROOT');
const root = output ? resolve(output) : fileURLToPath(new URL('../', import.meta.url)),
  books = !key || key === 'all' ? studyList : studyList.filter((s) => s.key === key);
assert.ok(books.length);
if (mode === 'write') await mkdir(root);
const result = [];
for (const s of books) result.push(await compileStudy(s, root, mode));
console.log(JSON.stringify(result, null, 2));
