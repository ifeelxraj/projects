export function records(items, validate, max = 500, key = 'id') {
  if (!Array.isArray(items) || items.length > max)
    throw new Error(`This notebook holds up to ${max} entries.`);
  const seen = new Set();
  return items.map((item) => {
    const clean = validate(item),
      id = clean[key];
    if (seen.has(id)) throw new Error('Duplicate notebook entry.');
    seen.add(id);
    return clean;
  });
}
export function choice(value, allowed, label) {
  if (!allowed.includes(value)) throw new Error(`Choose a valid ${label}.`);
  return value;
}
export function identity(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id))
    throw new Error('Invalid entry identity.');
  return id;
}
export function uniqueId(source = globalThis.crypto) {
  if (typeof source.randomUUID === 'function') return source.randomUUID();
  return Array.from(source.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}
