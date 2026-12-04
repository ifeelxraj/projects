// Frame tuple: offset %, x px, y px, rotation deg, scale %, opacity %. Numeric data only.
export const BOUNDS = [
  [0, 100],
  [-100, 100],
  [-100, 100],
  [-90, 90],
  [35, 160],
  [20, 100],
];
export function checkedTrack(track) {
  if (
    !Array.isArray(track) ||
    track.length < 3 ||
    track.length > 12 ||
    track[0]?.[0] !== 0 ||
    track.at(-1)?.[0] !== 100
  )
    throw Error('A material needs 3–12 keys, from 0% to 100%.');
  let prev = -1;
  for (const frame of track) {
    if (
      !Array.isArray(frame) ||
      frame.length !== 6 ||
      frame.some((v, i) => !Number.isInteger(v) || v < BOUNDS[i][0] || v > BOUNDS[i][1]) ||
      frame[0] <= prev
    )
      throw Error('Invalid material keyframe.');
    prev = frame[0];
  }
  return track;
}
export function pose(frame, power = 100) {
  const [, x, y, angle, size, opacity] = frame,
    p = power / 100;
  return `transform:translate(${+(x * p).toFixed(2)}px,${+(y * p).toFixed(2)}px) rotate(${+(angle * p).toFixed(2)}deg) scale(${+(1 + (size / 100 - 1) * p).toFixed(4)});opacity:${+(1 + (opacity / 100 - 1) * p).toFixed(4)}`;
}
export function frames(track, power) {
  return checkedTrack(track)
    .map((f) => `${f[0]}%{${pose(f, power)}}`)
    .join('');
}
export const fmtTime = (ms) => (ms / 1000).toFixed(2) + 's';
