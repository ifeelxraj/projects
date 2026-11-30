import {records,identity,uniqueId} from '../shared/between_us_records.mjs';import {bounded} from '../shared/between_us_dom.mjs';import {dayNumber} from '../shared/between_us_dates.mjs';
export function album(v){const name=bounded(v.name,70,'Album name');if(!name)throw new Error('Give this album a name.');return {id:identity(v.id),name};}
export const empty=()=>({albums:[{id:'us',name:'Our first album'}],photos:[]});
export function albums(list){const a=records(list,album,24);if(!a.length)throw new Error('Keep at least one album.');return a;}
export function addAlbum(data,name,id=uniqueId()){return {...data,albums:albums([...data.albums,{id,name}])};}
