import { BOUNDS } from './phasepress_motion.mjs';
import { score } from './phasepress_library.mjs';
export const channels = ['X', 'Y', 'Turn', 'Scale', 'Opacity'];
export function keys(program, rows = []) {
  if (!Array.isArray(rows) || rows.length > 30)
    throw Error('Keep at most 30 edited keys per section.');
  const seen = new Set();
  const clean = rows.map((r) => {
    if (!Array.isArray(r) || r.length !== 7 || !r.every(Number.isInteger))
      throw Error('Use integer layer, key and pose values.');
    const [l, k, ...v] = r,
      id = l + ':' + k;
    if (l < 0 || l > 2 || k <= 0 || k >= program.tracks[l].length - 1 || seen.has(id))
      throw Error('Only one override per interior material key.');
    if (v.some((x, i) => x < BOUNDS[i + 1][0] || x > BOUNDS[i + 1][1]))
      throw Error('An edited pose is outside its motion bounds.');
    seen.add(id);
    return [...r];
  });
  return clean.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
export function tracksFor(scene) {
  const base = score(scene.score);
  if (!scene.edits?.length) return base.tracks;
  const tracks = base.tracks.map((t) => t.map((f) => [...f]));
  for (const [l, k, ...values] of keys(base, scene.edits))
    tracks[l][k] = [tracks[l][k][0], ...values];
  return tracks;
}
export function changeKey(scene, l, k, values) {
  const raw = (scene.edits || []).filter((r) => r[0] !== l || r[1] !== k);
  if (values) raw.push([l, k, ...values]);
  return keys(score(scene.score), raw);
}
