export function exercise(rows, start) {
  if (
    !Array.isArray(rows) ||
    rows.length !== 128 ||
    !Number.isInteger(start) ||
    start < 1 ||
    start > 128
  )
    throw Error('Expected a full brief and a valid start.');
  const ids = Array.from({ length: 5 }, (_, i) => rows[(start - 1 + i * 29) % 128].id);
  let at = 0,
    finished = false;
  const attempts = new Map();
  return {
    ids,
    current: () => ids[at],
    record(r) {
      if (finished || ids[at] !== r.id || attempts.has(r.id)) return false;
      attempts.set(r.id, { missed: r.missed.length, extra: r.extra.length });
      return true;
    },
    next() {
      if (finished || !attempts.has(ids[at]))
        throw Error('Check this case before advancing.');
      if (at === ids.length - 1) {
        finished = true;
        return null;
      }
      return ids[++at];
    },
    report() {
      return {
        at,
        finished,
        reviewed: attempts.size,
        exact: [...attempts.values()].filter((v) => !v.missed && !v.extra).length,
        missed: [...attempts.values()].reduce((n, v) => n + v.missed, 0),
        extra: [...attempts.values()].reduce((n, v) => n + v.extra, 0),
      };
    },
  };
}
export function practiceDesk(d) {
  const s = d.module(
    'practice-room',
    'Five-case session',
    'Follow five different cases from this brief. Only your first checked review per case counts in this session.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<div class="actions"><button id="practice-start">Start session</button><button id="practice-next" disabled>Continue</button><button id="practice-stop" disabled>End session</button></div><p id="practice-status" role="status" class="readout"></p>',
  );
  let session = null;
  function info() {
    const q = session?.report(),
      same = session?.current() === d.get().row.id;
    d.$('practice-next').disabled = !q || q.finished || (same && q.reviewed <= q.at);
    d.$('practice-stop').disabled = !q || q.finished;
    d.$('practice-next').textContent = !same && q ? 'Return to session' : 'Continue';
    d.$('practice-start').disabled = !!q && !q.finished;
    d.$('practice-status').textContent = q
      ? `${q.finished ? 'Complete' : 'In session'} · ${q.reviewed}/5 reviewed · ${q.exact} exact · ${q.missed} missed holds · ${q.extra} false holds.`
      : 'No session running.';
  }
  async function jump(id) {
    const [c, m, n] = id.split('.');
    await d.open(c, m, +n);
  }
  d.listen('practice-start', 'click', () => {
    const { rows, no } = d.get();
    session = exercise(rows, no);
    d.setMarks([]);
    info();
  });
  d.listen('practice-stop', 'click', () => {
    session = null;
    info();
  });
  d.listen('practice-next', 'click', async () => {
    if (!session) return;
    const next = session.current() === d.get().row.id ? session.next() : session.current();
    if (next) await jump(next);
    info();
  });
  d.onGrade((r) => {
    session?.record(r);
    info();
  });
  d.onCase(info);
}
