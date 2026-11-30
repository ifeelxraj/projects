import test from 'node:test';import assert from 'node:assert/strict';import {event,keep,milestones} from '../red-letter-days/red_letter_days_model.mjs';
const first={id:'first',title:' First hello ',date:'2024-02-29'};
test('milestones have a bounded name, real date and unique identity',()=>{const a=keep([],first);assert.equal(a[0].title,'First hello');assert.equal(keep(a,{...first,title:'Hello again'}).length,1);assert.throws(()=>milestones([first,first]));assert.throws(()=>event({...first,title:' '}));assert.throws(()=>event({...first,date:'2025-02-29'}));});
