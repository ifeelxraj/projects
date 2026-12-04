import { evaluate, target } from './signal_school_engine.mjs';
export function contrastCase({ c, m, row }) {
  const [i, v] = row.swap,
    x = row.x.map((old, j) => (j === i ? v : old));
  const old = evaluate(c, m, row.x)[i],
    next = evaluate(c, m, x)[i];
  if (old.ok === next.ok) throw Error('No decision change.');
  return {
    i,
    old,
    next,
    from: [...row.x[i]],
    to: [...v],
    direction: next.ok ? 'clear' : 'hold',
  };
}
export function counterDesk(d) {
  const s = d.module(
    'counter-room',
    'Change one signal',
    'Keep the brief fixed. Predict what happens to one gate if a new evidence slip replaces the original.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<p id="counter-slip" class="slip"></p><div class="actions"><button id="predict-clear">It clears</button><button id="predict-hold">It goes on hold</button></div><p id="counter-answer" class="readout" role="status"></p>',
  );
  d.onCase((st) => {
    const { i, from, to } = contrastCase(st),
      r = st.c.rules[i];
    d.$('counter-slip').textContent =
      `${r.label} · ${r.fields.map((f, j) => f + ': ' + from[j] + ' → ' + to[j]).join(' · ')}. Budget: ${target(r, st.m.limits[i])}.`;
    d.$('counter-answer').textContent = '';
  });
  for (const guess of ['clear', 'hold'])
    d.listen('predict-' + guess, 'click', () => {
      const st = d.get(),
        q = contrastCase(st);
      d.$('counter-answer').textContent =
        `${q.direction === guess ? 'Correct.' : 'Not quite.'} ${st.c.rules[q.i].label}: ${+(q.old.n / q.old.d).toFixed(3)} → ${+(q.next.n / q.next.d).toFixed(3)} ${st.c.rules[q.i].unit}. The new decision is ${q.direction}.`;
    });
}
