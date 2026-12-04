import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { course, verifyCase } from './signal_school_engine.mjs';
export const root = new URL('./', import.meta.url);
const data = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
export const published = () => data('signal_school_index.json');
export async function load(key) {
  const keys = await published();
  if (!keys.includes(key)) throw Error('Unknown course.');
  const c = course(await data(`courses/signal_school_${key}.json`));
  if (c.id !== key) throw Error('Course identity mismatch.');
  return c;
}
export function checkPack(c, m, raw, full = true) {
  const rows = raw
    .trimEnd()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  if (!rows.length || rows.length > 128 || (full && rows.length !== 128))
    throw Error('Unexpected pack length.');
  const masks = new Set();
  rows.forEach((row, i) => {
    const mask = verifyCase(c, m, row, i + 1).join('/');
    if (masks.has(mask)) throw Error('Repeated decision profile.');
    masks.add(mask);
  });
  return rows.length;
}
export const packPath = (c, m) => `cases/${c.id}/signal_school_${m.id}.jsonl`;
export async function check(full = false) {
  let n = 0,
    missions = 0;
  for (const key of await published()) {
    const c = await load(key);
    for (const m of c.missions) {
      try {
        const raw = await readFile(new URL(packPath(c, m), root), 'utf8');
        n += checkPack(c, m, raw, full);
        missions++;
      } catch (e) {
        if (e.code !== 'ENOENT' || full) throw e;
      }
    }
  }
  return { missions, cases: n };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.includes('--stdin')) {
      const [key, id] = process.argv.slice(-2),
        c = await load(key),
        m = c.missions.find((b) => b.id === id);
      if (!m) throw Error('Unknown mission.');
      const chunks = [];
      for await (const chunk of process.stdin) chunks.push(chunk);
      console.log(checkPack(c, m, Buffer.concat(chunks).toString('utf8')));
    } else console.log(JSON.stringify(await check(process.argv.includes('--full'))));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
