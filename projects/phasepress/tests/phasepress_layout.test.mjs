import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, project } from '../phasepress_project.mjs';
import { site } from '../phasepress_render.mjs';
import { decode, encode } from '../phasepress_exchange.mjs';
test('three compositions travel with their panels; v1 files without a layout still open', () => {
  const d = fresh();
  delete d.scenes[0].layout;
  assert.equal(project(d).scenes[0].layout, 'split');
  for (const layout of ['split', 'mirror', 'poster']) {
    d.scenes[0].layout = layout;
    assert.equal(decode(encode(d)).scenes[0].layout, layout);
    assert.ok(site(d).includes('layout-' + layout + '"'));
  }
  d.scenes[0].layout = 'x" onclick="foo';
  assert.throws(() => site(d));
});
