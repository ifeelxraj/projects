import test from 'node:test';import assert from 'node:assert/strict';import {letter,save,letters} from '../open-when/open_when_letters.mjs';
const draft={id:'a',title:'A little sunshine',body:'Fictional writing sample.',signature:'With love'};
test('envelopes keep an occasion and sign-off and reject incomplete writing',()=>{assert.equal(letter(draft).occasion,'just because');assert.throws(()=>letter({...draft,body:' '}));assert.throws(()=>letters([draft,draft]));assert.equal(save(save([],draft),{...draft,body:'Revised'}).length,1);});
