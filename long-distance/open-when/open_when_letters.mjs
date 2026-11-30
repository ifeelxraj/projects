import {bounded} from '../shared/between_us_dom.mjs';import {identity,records,choice} from '../shared/between_us_records.mjs';import {dayNumber} from '../shared/between_us_dates.mjs';
export const occasions=['you miss me','you need a smile','we celebrate','it is a quiet night','just because'];
export function letter(v){const title=bounded(v.title,72,'Envelope title'),body=bounded(v.body,1400,'Letter');if(!title||!body)throw new Error('An envelope needs both a title and a letter.');const after=v.after??'';if(after!=='')dayNumber(after);return {id:identity(v.id),after,title,body,occasion:choice(v.occasion??'just because',occasions,'occasion'),signature:bounded(v.signature??'',48,'Sign-off')};}
export const letters=list=>records(list,letter,200);
export function save(rows,v){const item=letter(v);return letters([...rows.filter(x=>x.id!==item.id),item]);}

export function eligible(e,today){dayNumber(today);return !e.after||e.after<=today;}
