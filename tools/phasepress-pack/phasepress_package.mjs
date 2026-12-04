// Build tool only: the delivered editor has no imports, external fonts, HTTP
// requests or model dependencies. Generated HTML/archives do not belong in Git.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starter, editions } from '../../projects/phasepress/phasepress_starters.mjs';
import { site } from '../../projects/phasepress/phasepress_render.mjs';
import { encode } from '../../projects/phasepress/phasepress_exchange.mjs';
import { brief } from '../../projects/phasepress/phasepress_brief.mjs';
const root = fileURLToPath(new URL('../../projects/phasepress', import.meta.url));
function replaceOnce(text, needle, replacement) {
  if (text.split(needle).length !== 2)
    throw Error('Unrecognised studio entry markup: ' + needle);
  return text.replace(needle, () => replacement);
}
async function packet(dir) {
  const { outputFiles } = await build({
    entryPoints: [join(root, 'phasepress_studio.mjs')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    write: false,
    legalComments: 'inline',
  });
  const script = outputFiles[0].text;
  if (/<\/script[\s>/]/i.test(script)) throw Error('Unexpected script boundary.');
  const css = await readFile(join(root, 'phasepress_studio.css'), 'utf8');
  const icon =
    'data:image/svg+xml;base64,' +
    (await readFile(join(root, 'phasepress_mark.svg'))).toString('base64');
  let editor = await readFile(join(root, 'index.html'), 'utf8');
  editor = replaceOnce(
    editor,
    '<script type="module" src="phasepress_studio.mjs"></script>',
    '<script>' + script + '</script>',
  );
  editor = replaceOnce(
    editor,
    '<link rel="stylesheet" href="phasepress_studio.css" />',
    '<style>' + css + '</style>',
  );
  editor = replaceOnce(
    replaceOnce(editor, 'src="phasepress_mark.svg"', 'src="' + icon + '"'),
    'href="phasepress_mark.svg"',
    'href="' + icon + '"',
  );
  const doc = starter('afterimage');
  const files = {
    'Phasepress.html': editor,
    'index.html': site(doc),
    'afterimage.phasepress.json': encode(doc) + '\n',
    'claude-brief.txt': brief(doc, editions.find((e) => e.id === 'afterimage').goal) + '\n',
    'START-HERE.txt': `PHASEPRESS / PORTABLE STUDIO\n\n1. Unzip the whole kit. Double-click Phasepress.html in a modern browser: no install, internet or account needed.\n2. Choose Browse starter sites, or Import project and load afterimage.phasepress.json. Edit a headline and audition a score.\n3. Optional: open Claude brief, write your goal, generate and edit the prompt. Share it with Claude only if you choose. Paste its JSON reply, validate, then apply. No reply is run as code.\n4. Export HTML creates your website. The included index.html is a finished example. Upload just the exported HTML to your static host; keep your editable JSON separately.\n\nThe standalone pages honour reduced motion. Browser file storage can vary: use Download project JSON for a portable backup. To share a score bookmark, use a hosted copy of the editor.\n`,
  };
  await mkdir(dir);
  for (const [name, content] of Object.entries(files))
    await writeFile(join(dir, name), content, { flag: 'wx' });
  console.log(
    `Wrote ${Object.keys(files).length} files in ${dir}. Open Phasepress.html to edit or index.html to read.`,
  );
}
try {
  if (process.argv.length !== 3)
    throw Error('Usage: node phasepress_package.mjs NEW_DIRECTORY (parent must exist)');
  await packet(resolve(process.argv[2]));
} catch (e) {
  console.error(e.code === 'EEXIST' ? 'Output exists. Choose a new directory.' : e.message);
  process.exitCode = 1;
}
