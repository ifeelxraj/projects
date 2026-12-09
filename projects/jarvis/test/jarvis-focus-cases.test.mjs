import { strict as assert } from 'node:assert';
import test from 'node:test';
import { COUNT, DESKS, packs, START, material } from '../lab/jarvis-focus-cases.mjs';

test('catalog and workload axes change the actual queue, not just transcript labels',()=>{
  assert.equal(DESKS.length,17);assert.equal(packs.length,85);assert.equal(COUNT,882);
  const [base,over,done,walk,rush]=packs.slice(0,5).map(p=>material(p,1));
  assert.equal(over.tasks[3].minutes,base.tasks[3].minutes+9);assert.equal(done.tasks[4].done,true);
  assert.equal(walk.tasks.length,6);assert.equal((rush.tasks[3].due-START)/60000,rush.tasks[3].minutes+2);
  const rename={...packs[0],desk:{...DESKS[0],tasks:DESKS[0].tasks.map(t=>({...t,title:'Renamed '+t.title}))}};
  assert.equal(material(rename,1).input.physical,base.input.physical);assert.throws(()=>material(packs[0],0));
});
test('every published recipe has a different effective query before a single fixture is stored',()=>{
  const physical=new Set();
  for(const p of packs) for(let n=1;n<=COUNT;n++){const c=material(p,n);assert.ok(!physical.has(c.input.physical),c.id);physical.add(c.input.physical);}
  assert.equal(physical.size,74970);
});
