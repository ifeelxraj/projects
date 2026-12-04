import test from 'node:test';
import assert from 'node:assert/strict';
import { folio } from '../signal_school_folio.mjs';
import { command, lookup } from '../signal_school_cli.mjs';
import { decode } from '../../phasepress/phasepress_exchange.mjs';
import { site } from '../../phasepress/phasepress_render.mjs';
test('every discipline prints a valid 8-section working file accepted by the real Phasepress importer and HTML compiler', async () => {
  for (const { id, briefs } of await command(['courses'])) {
    const st = await lookup(id + '.' + briefs[0] + '.128'),
      doc = decode(JSON.stringify(folio(st))),
      html = site(doc);
    assert.equal(doc.scenes.length, 8);
    assert.ok(html.includes('id="scene-8"'));
    assert.doesNotMatch(html, /<script/i);
    assert.ok(doc.scenes.slice(1).every((s) => s.trigger === 'still'));
  }
});
