import test from 'node:test';import assert from 'node:assert/strict';import {serving} from './between_us_site.spec.mjs';import {app} from '../server/between_us_app.mjs';import {roomApi} from '../server/mixtape_api.mjs';
const headers={'Content-Type':'application/json'};
test('two HTTP clients can create, read, edit and close the same private mix',()=>serving(app(roomApi()),async base=>{
 const created=await fetch(base+'/api/rooms',{method:'POST',headers,body:'{}'});assert.equal(created.status,201);const {id,key}=await created.json(),u=base+'/api/rooms/'+id,h={...headers,Authorization:'Bearer '+key};
 assert.equal((await fetch(u)).status,404);const edit=await fetch(u,{method:'POST',headers:h,body:JSON.stringify({revision:0,action:{kind:'dedicate',text:'hello'}})});assert.equal(edit.status,200);assert.equal((await (await fetch(u,{headers:h})).json()).state.dedication,'hello');assert.equal((await fetch(u,{method:'DELETE',headers:h})).status,200);assert.equal((await fetch(u,{headers:h})).status,404);
}));

import {creationGate} from '../server/mixtape_rate.mjs';
test('creation quotas expire and cannot grow unbounded',()=>{let t=0;const allow=creationGate({limit:2,span:5,capacity:1,now:()=>t});assert.ok(allow('a'));assert.ok(allow('a'));assert.equal(allow('a'),false);assert.equal(allow('b'),false);t=6;assert.ok(allow('b'));});
