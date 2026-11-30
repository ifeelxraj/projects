import {dayNumber} from '../shared/between_us_dates.mjs';import {bounded} from '../shared/between_us_dom.mjs';import {records,choice} from '../shared/between_us_records.mjs';
export const flows=['not logged','spotting','light','medium','heavy'];
export const moods=['not logged','soft','energized','low','tender','irritable','steady'];
export function entry(v){dayNumber(v.date);return {date:v.date,mood:choice(v.mood??'not logged',moods,'mood'),flow:choice(v.flow,flows,'flow'),note:bounded(v.note,1600,'Journal note')};}
export const diary=items=>records(items,entry,1500,'date').sort((a,b)=>a.date.localeCompare(b.date));
export function saveDay(items,value){const e=entry(value);return diary([...items.filter(i=>i.date!==e.date),e]);}
