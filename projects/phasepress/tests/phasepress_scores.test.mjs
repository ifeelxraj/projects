import test from 'node:test';
import assert from 'node:assert/strict';
import { scores, score } from '../phasepress_library.mjs';
import { forms } from '../phasepress_catalog.mjs';
import { frames, checkedTrack } from '../phasepress_motion.mjs';
import { material } from '../phasepress_plates.mjs';
import { sceneFrom, project, fresh } from '../phasepress_project.mjs';
import { site, sceneCSS } from '../phasepress_render.mjs';
test('each score carries three complete, distinct transform tracks and prints an executable stylesheet', () => {
  const sig = new Set(),
    names = new Set();
  assert.ok(scores.length);
  for (const s of scores) {
    const signature = JSON.stringify(s.tracks);
    assert.ok(!sig.has(signature) && !names.has(s.name), s.id);
    sig.add(signature);
    names.add(s.name);
    assert.equal(score(s.id), s);
    const prefix = sceneCSS(sceneFrom(s));
    assert.equal((prefix.match(/@keyframes /g) || []).length, 3);
    assert.equal(new Set(s.tracks.map((t) => JSON.stringify(t))).size, 3);
    for (const t of s.tracks) {
      assert.deepEqual(t.at(-1), [100, 0, 0, 0, 100, 100]);
      assert.ok(t.some((f) => f[1] !== 0 || f[2] !== 0));
      assert.match(frames(t, 100), /100%\{transform:translate\(0px,0px\)/);
      assert.ok(t.every((f, i) => i === 0 || f[0] > t[i - 1][0]));
    }
    assert.deepEqual(
      project({ version: 1, name: 'Proof', scenes: [sceneFrom(s)] }).scenes[0],
      sceneFrom(s),
    );
  }
});
test('all plates have three independent finite vector drawings', () => {
  for (const k of Object.keys(forms)) {
    const layers = [0, 1, 2].map((l) => material(k, l));
    assert.equal(new Set(layers).size, 3);
    for (const svg of layers) {
      assert.ok(svg.length > 50 && !/NaN|Infinity|undefined/.test(svg));
    }
  }
});
test('projects reject bad inputs and print text as text without active code or network dependencies', () => {
  assert.throws(() => checkedTrack([]));
  assert.throws(() => score('__proto__'));
  const doc = fresh();
  doc.scenes[0].title = '</h2><script>alert(1)</script>';
  const html = site(doc);
  assert.ok(html.includes('&lt;script&gt;') && !html.includes('<script'));
  assert.ok(html.includes('prefers-reduced-motion'));
  assert.throws(() => site({ ...doc, scenes: [{ ...doc.scenes[0], ms: -1 }] }));
});
