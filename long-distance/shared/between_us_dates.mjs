const DAY=86400000;
export function dayNumber(iso){
 if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(iso))throw new Error('Use a date in YYYY-MM-DD format.');
 const t=Date.parse(iso+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==iso)throw new Error('Choose a real calendar date.');return t/DAY;
}
export function isoDay(n){if(!Number.isSafeInteger(n))throw new Error('Expected a whole day.');return new Date(n*DAY).toISOString().slice(0,10);}
export function localToday(now=new Date()){return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;}

export const daysApart=(a,b)=>dayNumber(b)-dayNumber(a);
export const shiftDays=(date,n)=>isoDay(dayNumber(date)+n);
export function prettyDay(date,options={month:'short',day:'numeric',year:'numeric'}){dayNumber(date);return new Intl.DateTimeFormat(undefined,{...options,timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));}

export function monthStart(date,offset=0){dayNumber(date);const d=new Date(date+'T12:00:00Z');d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+offset);return d.toISOString().slice(0,10);}
export function monthCells(date){const start=monthStart(date),end=monthStart(start,1),padding=(new Date(start+'T12:00:00Z').getUTCDay()+6)%7;
 return [...Array(padding).fill(null),...Array.from({length:daysApart(start,end)},(_,i)=>shiftDays(start,i))];}
