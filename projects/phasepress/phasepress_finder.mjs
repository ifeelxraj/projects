import { scores, collections, score } from './phasepress_library.mjs';
import { gestures, forms } from './phasepress_catalog.mjs'; // Interleave art AND motion on the unfiltered shelf. A collection still reads in press order.
const desks = collections.map((k) => scores.filter((s) => s.key === k)),
  index = [];
for (let r = 0; r < Math.max(...desks.map((a) => a.length)); r++)
  desks.forEach((a, i) => {
    if (r < a.length) index.push(a[(r + i) % a.length]);
  });
export function find(key, query = '') {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return (key ? scores.filter((s) => s.key === key) : index).filter((s) => {
    const hay = [
      s.id,
      s.name,
      forms[s.key].group,
      gestures[s.move].group,
      gestures[s.move].note,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}
export function linked(hash) {
  if (!hash.startsWith('#score=')) return null;
  if (hash.length > 90 || !/^#score=[a-z]+-[a-z]+$/.test(hash))
    throw Error('Incomplete score bookmark.');
  return score(hash.slice(7));
}
export function link(url, id) {
  const u = new URL(url);
  if (!['https:', 'http:'].includes(u.protocol))
    throw Error('Open the served studio to share a score.');
  u.username = u.password = u.search = '';
  u.hash = 'score=' + score(id).id;
  return u.href;
}
