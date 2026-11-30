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
