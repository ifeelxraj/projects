import test from 'node:test';import assert from 'node:assert/strict';import {letter,save,letters} from '../open-when/open_when_letters.mjs';
const draft={id:'a',title:'A little sunshine',body:'Fictional writing sample.',signature:'With love'};
test('envelopes keep an occasion and sign-off and reject incomplete writing',()=>{assert.equal(letter(draft).occasion,'just because');assert.throws(()=>letter({...draft,body:' '}));assert.throws(()=>letters([draft,draft]));assert.equal(save(save([],draft),{...draft,body:'Revised'}).length,1);});

import {eligible} from '../open-when/open_when_letters.mjs';
test('open-on dates use calendar days inclusively and allow undated letters',()=>{const e=letter({...draft,after:'2030-03-01'});assert.ok(!eligible(e,'2030-02-28'));assert.ok(eligible(e,'2030-03-01'));assert.ok(eligible(letter(draft),'2030-01-01'));assert.throws(()=>letter({...draft,after:'2030-02-30'}));});