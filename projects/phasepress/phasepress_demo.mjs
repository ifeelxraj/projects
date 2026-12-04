import assert from 'node:assert/strict';
import { scores } from './phasepress_library.mjs';
import { fresh, sceneFrom } from './phasepress_project.mjs';
import { site } from './phasepress_render.mjs';
const d = fresh();
d.scenes.push(sceneFrom(scores.at(-1)));
const html = site(d);
assert.ok(html.includes('scene-2'));
console.log(
  `Phasepress: printed two motion sections with ${scores.length} available scores; ${Buffer.byteLength(html)} standalone HTML bytes.`,
);
