import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
export async function site(req,res){
  if(req.url!=='/'){res.writeHead(404);return res.end('Not found');}
  const html=await readFile(new URL('index.html',root));
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);
}
