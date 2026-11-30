import {trackEntry} from './mixtape_track.mjs';import {playback} from './mixtape_timeline.mjs';
const fresh=now=>({seconds:0,stamp:now,playing:false});
export function emptyRoom(now){return {queue:[],current:null,timeline:fresh(now),dedication:''};}
export function change(room,action,now){
 if(action.kind==='add'){
  if(room.queue.length>=30)throw new Error('Your mixtape holds 30 songs.');
  const item=trackEntry(action.url,action.label);return {...room,queue:[...room.queue,item],current:room.current||item.key};
 }
 if(['play','pause','seek'].includes(action.kind)){if(!room.current)throw new Error('Add a song first.');return {...room,timeline:playback(room.timeline,action.kind,action.seconds,now)};}
 throw new Error('Unknown room control.');
}
