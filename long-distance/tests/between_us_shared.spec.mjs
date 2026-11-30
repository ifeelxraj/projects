import test from 'node:test';import assert from 'node:assert/strict';
import {bounded} from '../shared/between_us_dom.mjs';
test('user text is trimmed and excessive input is rejected, not silently cut',()=>{
 assert.equal(bounded('  dear  ',4),'dear');assert.throws(()=>bounded('dearest',4));assert.throws(()=>bounded(null,4));
});

import {dayNumber,isoDay,localToday} from '../shared/between_us_dates.mjs';
test('calendar days round-trip without silently rolling invalid dates',()=>{
 assert.equal(isoDay(dayNumber('2024-02-29')),'2024-02-29');assert.throws(()=>dayNumber('2025-02-29'));assert.throws(()=>dayNumber('June 1'));assert.equal(localToday(new Date(2025,0,2,23,59)),'2025-01-02');
});
