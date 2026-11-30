import { position } from './mixtape_timeline.mjs';

export function corrections(clock, now, actual, { force = false } = {}) {
  const target = position(clock, now),
    ops = [];
  if (!clock.playing && actual.playing) ops.push(['pause']);
  if (force || Math.abs(actual.seconds - target) > (clock.playing ? 2 : 0.8))
    ops.push(['seek', target]);
  if (clock.playing && !actual.playing) ops.push(['play']);
  return ops;
}
