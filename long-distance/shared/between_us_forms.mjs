import {el,notice} from './between_us_dom.mjs';
export const $=id=>document.getElementById(id);
export function report(text,error=false){notice($('status'),text,error);}
export async function attempt(fn){try{return await fn();}catch(e){report(e.message||'The change could not be saved.',true);}}
export function command(id,fn){$(id).addEventListener('click',()=>attempt(fn));}
export function submit(id,fn){$(id).addEventListener('submit',e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;attempt(fn).finally(()=>{if(b)b.disabled=false;});});}
export function options(select,values){select.replaceChildren(...values.map(([value,label])=>el('option',{value},label)));}
