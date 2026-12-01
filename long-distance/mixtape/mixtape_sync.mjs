import { position } from './mixtape_timeline.mjs';

// These are drift correction thresholds, not an accuracy guarantee.
export function corrections(clock, now, actual, { force = false, canSeek = true } = {}) {
  const target = position(clock, now),
    ops = [];
  if (!clock.playing && actual.playing) ops.push(['pause']);
  if (
    force ||
    (canSeek && Math.abs(actual.seconds - target) > (clock.playing ? 0.25 : 0.12))
  )
    ops.push(['seek', target]);
  if (clock.playing && !actual.playing) ops.push(['play']);
  return ops;
}
