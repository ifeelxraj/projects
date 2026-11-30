import {starts} from './petal_diary_model.mjs';import {daysApart,shiftDays} from '../shared/between_us_dates.mjs';
export function intervals(entries){const dates=starts(entries);return dates.slice(1).map((date,i)=>({from:dates[i],to:date,days:daysApart(dates[i],date)}));}
export function typical(entries){const recent=intervals(entries).slice(-6).map(i=>i.days).sort((a,b)=>a-b);if(recent.length<2)return null;const m=recent.length>>1;return recent.length%2?recent[m]:Math.round((recent[m-1]+recent[m])/2);}
