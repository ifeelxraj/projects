// This is the entire parent → player data contract. Never forward a room snapshot.
export function publicSong(s) {
  if (!s) return null;
  const valid =
    s.provider === 'youtube'
      ? /^[A-Za-z0-9_-]{11}$/
      : s.provider === 'spotify'
        ? /^[A-Za-z0-9]{22}$/
        : null;
  if (!valid || !valid.test(s.id) || typeof s.key !== 'string' || s.key.length > 80)
    throw new Error('Invalid player track.');
  return { provider: s.provider, id: s.id, key: s.key };
}
export function publicClock(c) {
  if (
    !c ||
    typeof c.playing !== 'boolean' ||
    !Number.isFinite(c.seconds) ||
    c.seconds < 0 ||
    c.seconds > 86400 ||
    !Number.isFinite(c.stamp)
  )
    throw new Error('Invalid playhead.');
  return { playing: c.playing, seconds: c.seconds, stamp: c.stamp };
}

export function mediaDuration(seconds) {
  return Number.isFinite(seconds) && seconds >= 1 && seconds <= 86400
    ? Math.floor(seconds)
    : null;
}
// A local status can update the display but never issue an edit to the room.
const phases = new Set([
  'idle',
  'loading',
  'ready',
  'starting',
  'playing',
  'muted',
  'blocked',
  'ended',
  'error',
]);
export function deviceStatus(data) {
  if (
    !phases.has(data?.state) ||
    typeof data.text !== 'string' ||
    !(data.key === null || (typeof data.key === 'string' && data.key.length <= 80))
  )
    return null;
  return {
    state: data.state,
    text: data.text.slice(0, 240),
    key: data.key,
    duration: mediaDuration(data.duration),
    driftMs:
      Number.isFinite(data.driftMs) && Math.abs(data.driftMs) <= 86400000
        ? data.driftMs
        : null,
  };
}
