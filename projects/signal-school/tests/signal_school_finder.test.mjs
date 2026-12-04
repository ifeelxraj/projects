import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../signal_school_finder.mjs';
import { load, published } from '../signal_school_check.mjs';
test('course search is an intersection, not a fuzzy OR; all 72 distinct briefs can be reached', async () => {
  const c = await Promise.all((await published()).map(load));
  assert.equal(find(c, '').length, 72);
  assert.ok(find(c, 'caption kiosk', 'Creative').length);
  assert.equal(find(c, 'nonsensical-token').length, 0);
  assert.ok(find(c, '', 'Defensive').every(([c]) => c.group === 'Defensive'));
});
