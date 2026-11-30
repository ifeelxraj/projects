import {chromium} from 'playwright-core';
import {createServer} from 'node:http';import {readdir} from 'node:fs/promises';import {once} from 'node:events';import assert from 'node:assert/strict';
import {deviceSite} from '../server/between_us_device_site.mjs';
import {app} from '../server/between_us_app.mjs';import {roomApi} from '../server/mixtape_api.mjs';
const device=createServer(deviceSite);device.listen(0,'127.0.0.1');await once(device,'listening');const deviceBase=`http://127.0.0.1:${device.address().port}`;
const server=createServer(app(roomApi(),deviceBase));server.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}`;let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--disable-dev-shm-usage']});
 for(const file of (await readdir(new URL('./',import.meta.url))).sort().filter(n=>n.endsWith('.scenario.mjs'))){
  const context=await browser.newContext(),errors=[];context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));context.setDefaultTimeout(6000);
  try{const page=await context.newPage();await (await import('./'+file)).run({page,context,base,assert});assert.deepEqual(errors,[]);console.log('PASS '+file);}finally{await context.close();}
 }
}finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));device.closeAllConnections();await new Promise(resolve=>device.close(resolve));}
