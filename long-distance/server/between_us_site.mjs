import {readFile} from 'node:fs/promises';
import {asset} from './between_us_static.mjs';
const root=new URL('../',import.meta.url);
export async function site(req,res){
  const file=asset(req.url);
  if(file){
    try{const bytes=await readFile(new URL(file.name,root));res.writeHead(200,{'Content-Type':file.type});return res.end(bytes);}
    catch(err){if(err.code!=='ENOENT'&&err.code!=='ENOTDIR'){res.writeHead(500);return res.end('Unavailable');}}
  }
  res.writeHead(404);res.end('Not found');
}
