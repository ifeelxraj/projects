import {readFile} from 'node:fs/promises';
import {asset} from './between_us_static.mjs';
const root=new URL('../',import.meta.url);
export async function site(req,res){
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
  const file=asset(req.url);
  if(file?.name==='mixtape/mixtape_device.html')res.setHeader('Referrer-Policy','origin');
  if(file){
    try{const bytes=await readFile(new URL(file.name,root));res.writeHead(200,{'Content-Type':file.type,'Content-Length':bytes.length});return res.end(req.method==='HEAD'?undefined:bytes);}
    catch(err){if(err.code!=='ENOENT'&&err.code!=='ENOTDIR'){res.writeHead(500);return res.end('Unavailable');}}
  }
  res.writeHead(404);res.end('Not found');
}
