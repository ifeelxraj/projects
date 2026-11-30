import {createServer} from 'node:http';
import {site} from './between_us_site.mjs';
const port=Number(process.env.PORT||3000);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be 1–65535');
const server=createServer(site);
server.listen(port,'0.0.0.0',()=>console.log(`Between Us listening on port ${port}`));
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{server.close();server.closeIdleConnections();});
