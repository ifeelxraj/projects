import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { site } from '../phasepress_render.mjs';
import { fresh, sceneFrom } from '../phasepress_project.mjs';
import { scores } from '../phasepress_library.mjs';
test('the proof uses an isolated frame, while the exported page needs neither a script nor a network asset', () => {
  assert.match(
    readFileSync(new URL('../phasepress_proof.mjs', import.meta.url), 'utf8'),
    /<iframe sandbox="" referrerpolicy="no-referrer"/,
  );
  const d = fresh();
  d.scenes.push(sceneFrom(scores.at(-1)));
  const h = site(d);
  for (const s of d.scenes) assert.ok(h.includes(s.title));
  assert.doesNotMatch(h, /<script|<iframe|\b(?:src|href)="https?:/i);
  assert.match(h, /@keyframes pp-1-2/);
});
