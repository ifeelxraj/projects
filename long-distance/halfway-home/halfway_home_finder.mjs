import { lookup, routes } from './halfway_home_atlas.mjs';
export const paces = [
  ['all', 'Any length'],
  ['short', 'First light · 5–7'],
  ['medium', 'Switchbacks · 8–10'],
  ['long', 'Long way round · 11–14'],
];
export const pace = (r) => (r.par < 8 ? 'short' : r.par < 11 ? 'medium' : 'long');
export const menu = (key, band = 'all') =>
  routes.filter((r) => r.key === key && (band === 'all' || pace(r) === band));
export function find(text) {
  if (typeof text !== 'string' || text.length > 32)
    throw Error('Use a route code such as orchard-01.');
  const m = /^([a-z]+)[ -]([0-9]{1,2})$/.exec(text.trim().toLowerCase());
  if (!m) throw Error('Use a route code such as orchard-01.');
  return lookup(`${m[1]}-${m[2].padStart(2, '0')}`);
}
