import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, project } from '../phasepress_project.mjs';
import { site } from '../phasepress_render.mjs';
import { decode, encode } from '../phasepress_exchange.mjs';
test('scroll motion is progressive, static mode is available without JavaScript and the system preference wins', () => {
  const d = fresh();
  d.scenes[0].trigger = 'scroll';
  const page = site(d);
  assert.match(page, /data-play="scroll"/);
  assert.match(page, /@supports\(animation-timeline:view\(\)\)/);
  assert.match(page, /prefers-reduced-motion:reduce/);
  assert.match(page, /id="still-view"/);
  d.scenes[0].trigger = 'still';
  assert.deepEqual(decode(encode(d)), d);
  d.scenes[0].trigger = 'infinite';
  assert.throws(() => project(d));
});
