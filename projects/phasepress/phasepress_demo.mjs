import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { scores } from './phasepress_library.mjs';
import { decode } from './phasepress_exchange.mjs';
import { starter, editions } from './phasepress_starters.mjs';
import { brief } from './phasepress_brief.mjs';
import { site } from './phasepress_render.mjs';
const sample = decode(
  await readFile(new URL('./examples/phasepress_afterimage.json', import.meta.url), 'utf8'),
);
assert.deepEqual(
  sample,
  starter('afterimage'),
  'documented import must match the printed starter',
);
const html = site(sample),
  prompt = brief(sample, editions.find((e) => e.id === 'afterimage').goal);
for (const [i, s] of sample.scenes.entries()) {
  assert.ok(html.includes(`href="#scene-${i + 1}"`) && html.includes(s.title));
  assert.ok(prompt.includes(s.score));
}
const keys = scores.reduce((n, s) => s.tracks.reduce((sum, t) => sum + t.length, n), 0);
console.log(
  `Phasepress: printed ${sample.name} (${sample.scenes.length} sections; ${Buffer.byteLength(html)} standalone HTML bytes). Library: ${scores.length} scores, ${keys} material keys. No uploads or model calls.`,
);
