// One post-cue result per admitted seat on manual Sync, not continuous tracking.
// A missing or blocked player is never counted as an aligned player.
const labels = {
  off: 'not connected',
  blocked: 'needs a tap',
  muted: 'muted',
  error: 'unavailable',
  ended: 'track ended',
  unknown: 'no settled position',
};
export function syncCheck({ now, measure, send }) {
  const box = document.getElementById('sync-check');
  let timer, round;
  function reset() {
    clearTimeout(timer);
    round = null;
    box.hidden = true;
    box.textContent = '';
  }
  function describe(c) {
    if (!c) return 'no report';
    if (c.driftMs == null) return labels[c.phase] || labels.unknown;
    return `${c.phase === 'ready' ? 'paused' : 'playing'}, ${Math.abs(c.driftMs)} ms ${c.driftMs === 0 ? 'offset' : c.driftMs < 0 ? 'behind' : 'ahead'}`;
  }
  return {
    reset,
    show(s) {
      const { survey, stamp } = s.state.timeline;
      if (!survey) return reset();
      box.hidden = false;
      const line =
        'Last sync check · ' +
        s.people.map((p) => p.name + ': ' + describe(p.check)).join(' · ');
      if (box.textContent !== line) box.textContent = line;
      if (round === survey) return;
      clearTimeout(timer);
      round = survey;
      if (s.people.find((p) => p.id === s.self.id)?.check || now() - stamp > 10000) return;
      const since = performance.now();
      function reply() {
        if (round !== survey) return;
        const reading = measure(since);
        if (reading.phase === 'unknown' && now() - stamp < 5000) {
          timer = setTimeout(reply, 300);
          return;
        }
        // The private session can disappear between a local reading and delivery. A
        // failed report is left as “no report”; it never triggers an edit or a retry storm.
        send({ survey, ...reading }).catch(() => {});
      }
      timer = setTimeout(reply, Math.max(250, stamp - now() + 550));
    },
  };
}
