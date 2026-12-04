// Build-only: the two partners can each open the resulting file with networking off.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { briefFor, example } from '../../long-distance/second-line/second_line_coach.mjs';
import { begin } from '../../long-distance/second-line/second_line_rehearsal.mjs';
const root = fileURLToPath(new URL('../../long-distance/second-line/', import.meta.url)),
  read = (p) => readFile(join(root, p), 'utf8');
function one(html, s, r) {
  if (html.split(s).length !== 2) throw Error('Unexpected entry markup: ' + s);
  return html.replace(s, () => r);
}
const dataSvg = (text) =>
  'data:image/svg+xml;base64,' + Buffer.from(text).toString('base64');
const hash = (s) => "'sha256-" + createHash('sha256').update(s).digest('base64') + "'";
async function pack(dir) {
  const out = await build({
    entryPoints: [join(root, 'second_line_desk.mjs')],
    write: false,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'inline',
  });
  const script = out.outputFiles[0].text,
    css =
      (await read('../shared/between_us_base.css')) +
      '\n' +
      (await read('second_line_desk.css'));
  if (/<\/script[\s>/]/i.test(script) || /<\/style[\s>/]/i.test(css))
    throw Error('Unexpected HTML boundary in bundled content.');
  const policy = `default-src 'none'; script-src ${hash(script)}; style-src ${hash(css)}; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'`;
  let html = await read('index.html');
  html = one(
    html,
    '<meta charset="utf-8" />',
    '<meta charset="utf-8" />\n<meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '" />',
  );
  html = one(html, '<link rel="stylesheet" href="../shared/between_us_base.css" />', '');
  html = one(
    html,
    '<link rel="stylesheet" href="second_line_desk.css" />',
    '<style>' + css + '</style>',
  );
  html = one(
    html,
    'href="../shared/between_us_mark.svg"',
    'href="' + dataSvg(await read('../shared/between_us_mark.svg')) + '"',
  );
  html = one(
    html,
    'src="second_line_switchboard.svg"',
    'src="' + dataSvg(await read('second_line_switchboard.svg')) + '"',
  );
  html = one(
    html,
    'class="wordmark" href="../index.html"',
    'class="wordmark" href="#main"',
  );
  html = one(
    html,
    'class="home" href="../index.html">← All spaces',
    'class="home" href="#drill">Practice a callback ↓',
  );
  html = one(
    html,
    '<script type="module" src="second_line_desk.mjs"></script>',
    '<script>' + script + '</script>',
  );
  const files = {
    'Second-Line.html': html,
    'fictional-hinglish-brief.txt':
      briefFor(begin('new-contact', 'no-answer'), 'waiting', 'hinglish') + '\n',
    'sample-recommendation.json': JSON.stringify(example, null, 2) + '\n',
    'START-HERE.txt': `SECOND LINE / A FIELD GUIDE FOR TWO\n\nOpen Second-Line.html in a modern browser, even with networking off. Each partner can keep a separate copy. No install, account, API key or cloud connection.\n\n1. Plan a first call on your clock plus a backup. Choose a previously agreed route, not a contact from the questionable message. No phone number or name belongs in the card.\n2. Download a plan card. Send it yourself through a route you already trust. The recipient can preview it, choose a future window or neither, and share a reply. Reopen the original to match the returned details. Cards are readable and editable, not proof of identity.\n3. Pick a fictional security rehearsal and try the three decisions. If nobody answers, the requested change stays on hold.\n4. Optional: preview the fictional brief and copy it into your own Claude Pro chat. A Hinglish sample is included. Do not send your plan or a real message. Paste back only the short recommendation JSON, check it and explicitly start the reviewed round. The sample works without a subscription.\n\nReload clears the app’s memory. A downloaded plan, calendar event or clipboard copy remains wherever you put it. Nothing calls, sends or verifies a real person.\n`,
  };
  await mkdir(dir);
  for (const [file, body] of Object.entries(files))
    await writeFile(join(dir, file), body, { flag: 'wx' });
  console.log(
    `Second Line: wrote ${Object.keys(files).length} offline kit files to ${dir}`,
  );
}
try {
  if (process.argv.length !== 3)
    throw Error('Usage: node second_line_package.mjs NEW_DIRECTORY');
  await pack(resolve(process.argv[2]));
} catch (e) {
  console.error(
    e.code === 'EEXIST' ? 'Choose a new directory. Nothing overwritten.' : e.message,
  );
  process.exitCode = 1;
}
