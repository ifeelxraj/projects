// Build-only dependency shared with Phasepress; never needed to run the offline HTML.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import {
  check,
  load,
  published,
  packPath,
} from '../../projects/signal-school/signal_school_check.mjs';
import { lookup } from '../../projects/signal-school/signal_school_cli.mjs';
import { folio } from '../../projects/signal-school/signal_school_folio.mjs';
import { csv } from '../../projects/signal-school/signal_school_report.mjs';
import { site } from '../../projects/phasepress/phasepress_render.mjs';
const root = fileURLToPath(new URL('../../projects/signal-school/', import.meta.url));
const read = (p) => readFile(join(root, p), 'utf8');
function once(text, pattern, value) {
  if (text.split(pattern).length !== 2) throw Error('Unexpected entry markup.');
  return text.replace(pattern, () => value);
}
async function pack(out) {
  const totals = await check(true);
  if (totals.cases !== 9216 || totals.missions !== 72)
    throw Error('Incomplete curriculum.');
  const paths = ['signal_school_index.json'];
  for (const key of await published()) {
    const c = await load(key);
    paths.push(
      `courses/signal_school_${key}.json`,
      ...c.missions.map((m) => packPath(c, m)),
    );
  }
  const textStore = Object.fromEntries(
    await Promise.all(paths.map(async (p) => [p, await read(p)])),
  );
  const payload = JSON.stringify(textStore).replaceAll('<', '\\u003c');
  const bundle = await build({
      entryPoints: [join(root, 'signal_school_desk.mjs')],
      write: false,
      bundle: true,
      platform: 'browser',
      format: 'iife',
      target: 'es2022',
      minify: true,
      legalComments: 'inline',
    }),
    script = bundle.outputFiles[0].text;
  if (/<\/script[\s>/]/i.test(script)) throw Error('Unexpected script boundary.');
  let page = await read('index.html');
  const icon =
    'data:image/svg+xml;base64,' +
    Buffer.from(await read('signal_school_mark.svg')).toString('base64');
  page = once(page, 'href="signal_school_mark.svg"', 'href="' + icon + '"');
  page = once(page, 'src="signal_school_mark.svg"', 'src="' + icon + '"');
  page = once(
    page,
    '<link rel="stylesheet" href="signal_school_desk.css" />',
    '<style>' + (await read('signal_school_desk.css')) + '</style>',
  );
  page = once(
    page,
    '<script type="module" src="signal_school_desk.mjs"></script>',
    '<script id="case-store" type="application/json">' +
      payload +
      '</script><script>' +
      script +
      '</script>',
  );
  const st = await lookup('motion.press.077'),
    lesson = folio(st);
  await mkdir(out);
  for (const [name, data] of Object.entries({
    'Signal-School.html': page,
    'sample-lesson.html': site(lesson),
    'sample.phasepress.json': JSON.stringify(lesson, null, 2),
    'seven-gates.csv': csv(st),
    'START-HERE.txt':
      'Unzip and double-click Signal-School.html in a modern browser. All 12 courses, 72 briefs and 9,216 practice cases are inside. No connection, install, sign-in or API key. Mark the holds, then check your review. Open the tools for alternate measurements, repairs, review receipts or the optional Claude prompt. The sample lesson is a separate scriptless, motion-enabled teaching site. No real incidents or private data are included.\n',
  }))
    await writeFile(join(out, name), data, { flag: 'wx' });
  console.log(
    `Packaged ${totals.cases} reference exercises; open Signal-School.html in ${out}.`,
  );
}
try {
  if (process.argv.length !== 3)
    throw Error('Usage: node signal_school_package.mjs NEW_DIRECTORY');
  await pack(resolve(process.argv[2]));
} catch (e) {
  console.error(
    e.code === 'EEXIST' ? 'Choose a new directory. Nothing overwritten.' : e.message,
  );
  process.exitCode = 1;
}
