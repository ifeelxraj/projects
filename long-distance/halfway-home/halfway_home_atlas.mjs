import { districts } from './halfway_home_places.mjs';
import { rows } from './halfway_home_routes.mjs';
export const routes = rows.map(([id, left, right, start, goal, par]) => {
  const [key, serial] = id.split('-'),
    district = districts[key],
    i = Number(serial) - 1;
  const landmarks = [district.indigo[i % 4], district.amber[Math.floor(i / 4)]];
  return {
    id,
    key,
    serial,
    district,
    landmarks,
    label: landmarks.join(' ↔ '),
    walls: [left, right],
    start,
    goal,
    par,
  };
});
const byId = new Map(routes.map((r) => [r.id, r]));
export function lookup(id) {
  const r = byId.get(id);
  if (!r) throw Error('This route is not in the atlas.');
  return r;
}
export const chapters = [...new Set(routes.map((r) => r.key))];
