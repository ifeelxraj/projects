import { clockOffset } from './mixtape_timeline.mjs';
// Sample only cheap clock pings, never an edit, title lookup or held watch.
// Anchor to monotonic browser time so NTP/device wall-clock changes don't move audio.
export function roomClock(local = () => performance.timeOrigin + performance.now()) {
  let samples = [],
    offset = 0;
  return {
    local,
    now: () => local() + offset,
    reset(server) {
      samples = [];
      offset = server - local();
    },
    forgetSamples() {
      samples = [];
    },
    sample(sent, received, server) {
      const rtt = received - sent;
      if (!Number.isFinite(server) || rtt < 0 || !Number.isFinite(rtt)) return;
      samples = samples.filter((s) => received - s.at < 45000).slice(-15);
      samples.push({ at: received, rtt, offset: clockOffset(sent, received, server) });
      offset = samples.reduce((best, s) => (s.rtt <= best.rtt ? s : best)).offset;
    },
  };
}
