/** Fictional focus desks. All test times below are relative to one simulated start, not Git times. */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const DESKS = JSON.parse(readFileSync(new URL('./jarvis-desks.json', import.meta.url), 'utf8'));
export const START = Date.UTC(2030, 0, 15, 10);
export const MODES = ['listed','overrun','handoff','walk-in','rush'];
export const HORIZONS = [10, 15, 22, 30, 45, 60, 90];
export const SHIFTS = [-12, -6, -1, 0, 1, 6, 12];
export const ESTIMATES = [-4, -2, 0, 2, 5, 9];
export const URGENCY = ['low','normal','high'];
export const COUNT = HORIZONS.length * SHIFTS.length * ESTIMATES.length * URGENCY.length;
export const SPAN = 98;
export const workedOrdinal = 1 + 126 * 3 + 18 * 3 + 3 * 2 + 1;
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const caseId = (code, n) => `${code}-${String(n).padStart(4,'0')}`;
export const shardName = n => `jarvis_focus_${String(n).padStart(3,'0')}.jsonl`;
export const packs = DESKS.flatMap((desk,i) => MODES.map((mode,j) => {
  const code='J'+String(i*MODES.length+j+1).padStart(2,'0');
  return { code, desk, mode, folder:`${code.toLowerCase()}-${desk.slug}-${mode}` };
}));
export function material(pack, n) {
  if (!Number.isInteger(n) || n < 1 || n > COUNT) throw new Error('Unknown focus case ordinal.');
  const i=n-1, minutes=HORIZONS[Math.floor(i/126)], shift=SHIFTS[Math.floor(i/18)%7], extra=ESTIMATES[Math.floor(i/3)%6], urgency=URGENCY[i%3];
  const tasks=pack.desk.tasks.map((t,j)=>({...t,id:j+1,done:false}));
  if(pack.mode==='overrun') tasks[3].minutes+=9;
  if(pack.mode==='handoff') tasks[4].done=true;
  if(pack.mode==='walk-in') tasks.push({...pack.desk.walk_in,id:tasks.length+1,done:false});
  if(pack.mode==='rush') { tasks[3].due=tasks[3].minutes+2; tasks[3].priority='high'; }
  tasks[0].due+=shift;tasks[1].minutes+=extra;tasks[2].priority=urgency;
  // Deliberately exclude titles, numeric IDs, synthetic date, closed items and case label.
  const facts=tasks.filter(t=>!t.done).map(t=>JSON.stringify([t.minutes,t.priority,t.due])).sort();
  const input={minutes,shift,extra,urgency,physical:hash(JSON.stringify([minutes,facts]))};
  for(const t of tasks) if(t.due!==null) t.due=START+60000*t.due;
  return { id:caseId(pack.code,n), input, tasks, start:START };
}
