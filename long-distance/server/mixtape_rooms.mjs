import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';import {emptyRoom,change} from '../mixtape/mixtape_queue.mjs';import {fail} from './between_us_json.mjs';
const digest=k=>createHash('sha256').update(k).digest();
export class Rooms{
 #rooms=new Map();
 constructor({now=Date.now,limit=256,life=12*3600000,idle=2*3600000}={}){Object.assign(this,{now,limit,life,idle});}
 create(){const now=this.now(),id=randomBytes(9).toString('base64url'),key=randomBytes(24).toString('base64url');this.#rooms.set(id,{digest:digest(key),state:emptyRoom(now),revision:0,born:now,seen:now});return {id,key};}
 find(id,key){const entry=this.#rooms.get(id);if(!entry||typeof key!=='string'||key.length!==32||!timingSafeEqual(entry.digest,digest(key)))fail(404,'Room unavailable or invitation incorrect.');entry.seen=this.now();return entry;}
 snapshot(id,key){const e=this.find(id,key);return {state:structuredClone(e.state),revision:e.revision,now:this.now()};}
}
