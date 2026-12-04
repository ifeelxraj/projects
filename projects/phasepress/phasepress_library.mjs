import { forms, gestures } from './phasepress_catalog.mjs';
import { packs } from './scores/phasepress_packs.mjs';
import { checkedTrack } from './phasepress_motion.mjs';
export const scores = [];
const byId = new Map();
for (const [key, rows] of packs) {
  if (!Object.hasOwn(forms, key)) throw Error('Unknown collection.');
  for (const [move, ms, ...tracks] of rows) {
    const id = key + '-' + move;
    if (
      !Object.hasOwn(gestures, move) ||
      byId.has(id) ||
      !Number.isInteger(ms) ||
      ms < 800 ||
      ms > 8000 ||
      tracks.length !== 3
    )
      throw Error('Invalid score: ' + id);
    tracks.forEach(checkedTrack);
    const s = {
      id,
      key,
      move,
      ms,
      tracks,
      name: forms[key].name + ' / ' + gestures[move].name,
    };
    scores.push(s);
    byId.set(id, s);
  }
}
export function score(id) {
  const s = byId.get(id);
  if (!s) throw Error('Unknown score: ' + String(id).slice(0, 48));
  return s;
}
export const collections = [...new Set(scores.map((s) => s.key))];
