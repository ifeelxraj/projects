import { locate } from './tapehouse_books.mjs';
export const blank = () => ({ v: 1, pins: [], attempts: [] });
const valid = (id) => {
  try {
    locate(id);
    return true;
  } catch {
    return false;
  }
};
export function restore(text) {
  try {
    if (typeof text !== 'string' || text.length > 12000) return blank();
    const m = JSON.parse(text);
    if (m?.v !== 1 || !Array.isArray(m.pins) || !Array.isArray(m.attempts)) return blank();
    const pins = [...new Set(m.pins.filter(valid))].slice(0, 48),
      seen = new Set(),
      attempts = [];
    for (const a of m.attempts) {
      if (!a || !valid(a.id) || seen.has(a.id) || typeof a.ok !== 'boolean') continue;
      seen.add(a.id);
      attempts.push({ id: a.id, ok: a.ok });
      if (attempts.length === 96) break;
    }
    return { v: 1, pins, attempts };
  } catch {
    return blank();
  }
}
export function togglePin(m, id) {
  locate(id);
  if (m.pins.includes(id)) return { ...m, pins: m.pins.filter((p) => p !== id) };
  if (m.pins.length === 48) throw Error('Notebook full: remove a pin first (48 maximum).');
  return { ...m, pins: [id, ...m.pins] };
}
export function recordAttempt(m, id, ok) {
  locate(id);
  if (ok === null) return m;
  if (typeof ok !== 'boolean') throw Error('Invalid trial result.');
  return {
    ...m,
    attempts: [{ id, ok }, ...m.attempts.filter((a) => a.id !== id)].slice(0, 96),
  };
}
