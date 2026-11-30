import { trackEntry } from './mixtape_track.mjs';
import { playback } from './mixtape_timeline.mjs';

const fresh = (now) => ({ seconds: 0, stamp: now, playing: false });
const switchTo = (room, key, now) => ({
  ...room,
  current: key,
  timeline: { ...fresh(now), playing: room.timeline.playing },
});
export function emptyRoom(now) {
  return { queue: [], current: null, timeline: fresh(now), dedication: '' };
}
export function change(room, action, now) {
  if (
    !action ||
    Array.isArray(action) ||
    typeof action !== 'object' ||
    typeof action.kind !== 'string'
  )
    throw new Error('Choose a valid room control.');
  if (action.kind === 'add') {
    if (room.queue.length >= 30) throw new Error('Your mixtape holds 30 songs.');
    const item = trackEntry(action.url, action.label);
    return { ...room, queue: [...room.queue, item], current: room.current || item.key };
  }
  if (['play', 'pause', 'seek'].includes(action.kind)) {
    if (!room.current) throw new Error('Add a song first.');
    return { ...room, timeline: playback(room.timeline, action.kind, action.seconds, now) };
  }
  if (action.kind === 'select') {
    if (!room.queue.some((s) => s.key === action.key))
      throw new Error('That song is no longer in the queue.');
    return switchTo(room, action.key, now);
  }
  if (action.kind === 'skip') {
    const i = room.queue.findIndex((s) => s.key === room.current);
    const song = [-1, 1].includes(action.by) && i >= 0 && room.queue[i + action.by];
    if (!song) throw new Error('No song in that direction.');
    return switchTo(room, song.key, now);
  }
  if (action.kind === 'remove') {
    const i = room.queue.findIndex((s) => s.key === action.key);
    if (i < 0) throw new Error('Song not found.');
    const queue = room.queue.filter((s) => s.key !== action.key);
    if (room.current !== action.key) return { ...room, queue };
    return {
      ...room,
      queue,
      current: queue[Math.min(i, queue.length - 1)]?.key || null,
      timeline: fresh(now),
    };
  }
  if (action.kind === 'rename') {
    const item = room.queue.find((s) => s.key === action.key);
    if (!item) throw new Error('That song is no longer in the queue.');
    const label = typeof action.label === 'string' && action.label.trim();
    if (!label || label.length > 80) throw new Error('Use a song name of 1–80 characters.');
    return {
      ...room,
      queue: room.queue.map((s) =>
        s === item ? { ...item, label, titleUnavailable: false } : s,
      ),
    };
  }
  if (action.kind === 'move') {
    const i = room.queue.findIndex((s) => s.key === action.key),
      j = i + action.by;
    if (i < 0 || ![1, -1].includes(action.by) || j < 0 || j >= room.queue.length)
      throw new Error('Cannot move that song there.');
    const queue = [...room.queue];
    [queue[i], queue[j]] = [queue[j], queue[i]];
    return { ...room, queue };
  }
  if (action.kind === 'dedicate') {
    if (typeof action.text !== 'string' || action.text.trim().length > 160)
      throw new Error('Dedications hold up to 160 characters.');
    return { ...room, dedication: action.text.trim() };
  }
  if (action.kind === 'heart') return { ...room, heartAt: now };
  throw new Error('Unknown room control.');
}
