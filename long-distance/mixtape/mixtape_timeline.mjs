export const MAX_SECONDS = 86400;
export function position(state, now) {
  return Math.min(
    MAX_SECONDS,
    Math.max(
      0,
      state.seconds + (state.playing ? Math.max(0, now - state.stamp) / 1000 : 0),
    ),
  );
}
export function playback(state, kind, value, now) {
  const seconds = position(state, now);
  if (kind === 'play' || kind === 'pause')
    return { seconds, stamp: now, playing: kind === 'play' };
  if (kind === 'seek' && Number.isFinite(value) && value >= 0 && value <= MAX_SECONDS)
    return { seconds: value, stamp: now, playing: state.playing };
  throw new Error('Invalid playback change.');
}

export function clockOffset(sent, received, server) {
  return server - (sent + received) / 2;
}
export function timecode(value) {
  const n = Math.max(0, Math.floor(value));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}
export function readTime(text) {
  if (!/^\d{1,4}:[0-5]\d$/.test(text)) throw new Error('Use minutes:seconds, like 1:24.');
  const [m, s] = text.split(':').map(Number);
  if (m * 60 + s > MAX_SECONDS) throw new Error('Position is too long.');
  return m * 60 + s;
}
