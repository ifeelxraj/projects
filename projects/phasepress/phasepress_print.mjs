import { open, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { site } from './phasepress_render.mjs';
import { LIMIT, decode, encode } from './phasepress_exchange.mjs';
import { editions, starter } from './phasepress_starters.mjs';
import { brief } from './phasepress_brief.mjs';
const usage =
  'Usage: node phasepress_print.mjs list | sample ID | check FILE | export FILE NEW.html | brief FILE "Design goal"';
async function load(path) {
  const file = await open(path, 'r');
  try {
    if (!(await file.stat()).isFile()) throw Error('Expected a regular project JSON file.');
    const buf = Buffer.alloc(LIMIT + 1);
    let pos = 0;
    while (pos < buf.length) {
      const { bytesRead } = await file.read(buf, pos, buf.length - pos, pos);
      if (!bytesRead) break;
      pos += bytesRead;
    }
    if (pos > LIMIT) throw Error('Keep the project under 64 KiB.');
    return decode(buf.subarray(0, pos).toString('utf8'));
  } finally {
    await file.close();
  }
}
export async function print(args) {
  const [cmd, a, b] = args;
  if (cmd === 'list' && args.length === 1)
    return editions.map((s) => s.id + ' — ' + s.name).join('\n');
  if (cmd === 'sample' && args.length === 2) return encode(starter(a));
  if (cmd === 'check' && args.length === 2) {
    const d = await load(a);
    return `Valid: ${d.name} / ${d.scenes.length} section(s).`;
  }
  if (cmd === 'brief' && args.length === 3) return brief(await load(a), b);
  if (cmd === 'export' && args.length === 3) {
    if (!/\.html?$/i.test(b)) throw Error('Choose a new .html output file.');
    const html = site(await load(a));
    await writeFile(b, html, { encoding: 'utf8', flag: 'wx' });
    return `Printed ${Buffer.byteLength(html)} bytes to ${b}`;
  }
  throw Error(usage);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log(await print(process.argv.slice(2)));
  } catch (e) {
    console.error(
      e.code === 'EEXIST'
        ? 'Output already exists. Choose a new file; nothing overwritten.'
        : e.message,
    );
    process.exitCode = 1;
  }
}
