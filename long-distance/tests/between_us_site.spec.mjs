import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {site} from '../server/between_us_site.mjs';
export async function serving(handler,run){
  const srv=createServer(handler);await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  try{await run(`http://127.0.0.1:${srv.address().port}`);}finally{srv.closeAllConnections();await new Promise(r=>srv.close(r));}
}
test('collection serves its welcome page',()=>serving(site,async base=>{
  const res=await fetch(base);assert.equal(res.status,200);assert.match(await res.text(),/Between Us/);
}));
