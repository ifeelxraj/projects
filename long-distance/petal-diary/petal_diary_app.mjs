import {calendar} from '../shared/between_us_calendar.mjs';import {localToday,prettyDay,monthStart} from '../shared/between_us_dates.mjs';import {notebook} from '../shared/between_us_notebook.mjs';import {$,attempt,command,options,report,submit} from '../shared/between_us_forms.mjs';import {el} from '../shared/between_us_dom.mjs';import {diary,entry,flows,checkedSave} from './petal_diary_model.mjs';
const book=notebook('petal-diary',diary,()=>[]);let selected=localToday(),month=monthStart(selected),rows=[];
function redraw(){rows=book.read();calendar($('calendar'),{month,selected,describe:d=>rows.some(e=>e.date===d)?'Logged check-in':'',onMonth:m=>{month=m;attempt(redraw);},onSelect:pick});}
function pick(date){selected=date;month=monthStart(date);redraw();const e=rows.find(e=>e.date===date)||entry({date,flow:'not logged',note:''});$('day-title').textContent=prettyDay(date);$('flow').value=e.flow;$('note').value=e.note;}
function formDay(){return {date:selected,flow:$('flow').value,note:$('note').value};}
options($('flow'),flows.map(v=>[v,v]));submit('day-form',()=>{book.update(list=>checkedSave(list,formDay()));pick(selected);report('Saved on this device only.');});
queueMicrotask(()=>attempt(()=>pick(selected)));
