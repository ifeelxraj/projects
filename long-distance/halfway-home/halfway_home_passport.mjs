import { notebook } from '../shared/between_us_notebook.mjs';
import { lookup, routes } from './halfway_home_atlas.mjs';
// Opt-in only: store public route IDs, never seats, move logs, positions or link fragments.
function validate(ids) {
  if (!Array.isArray(ids) || ids.length > routes.length || new Set(ids).size !== ids.length)
    throw Error('Invalid passport.');
  for (const id of ids) lookup(id);
  return [...ids];
}
export function passport(storage) {
  const book = notebook('halfway-home-passport', validate, () => [], storage);
  return {
    read: book.read,
    stamp(route, pair) {
      if (route.goal !== pair) throw Error('Both couriers must arrive before stamping.');
      return book.update((ids) => (ids.includes(route.id) ? ids : [...ids, route.id]));
    },
    erase: book.clear,
  };
}
