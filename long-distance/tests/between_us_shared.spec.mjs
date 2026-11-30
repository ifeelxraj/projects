import test from 'node:test';import assert from 'node:assert/strict';
import {bounded} from '../shared/between_us_dom.mjs';
test('user text is trimmed and excessive input is rejected, not silently cut',()=>{
 assert.equal(bounded('  dear  ',4),'dear');assert.throws(()=>bounded('dearest',4));assert.throws(()=>bounded(null,4));
});
