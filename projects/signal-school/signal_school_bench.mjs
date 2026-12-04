import { evaluate, target } from './signal_school_engine.mjs';
export function revise(state, i, values) {
  if (!Number.isInteger(i) || !state.c.rules[i]) throw Error('Unknown gate.');
  const x = state.row.x.map((v, j) => (j === i ? [...values] : [...v]));
  return { x, report: evaluate(state.c, state.m, x) };
}
export function benchDesk(d) {
  const s = d.module(
    'bench-tools',
    'Measurement bench',
    'Change one observation and recalculate it against the published brief. The reference case and your marks stay unchanged.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    `<label class="dialog-field">Inspect gate<select id="bench-gate"></select></label><div class="raw-fields" id="bench-values"></div><div class="actions"><button id="bench-run">Measure alternative</button><button id="bench-reset">Original readings</button></div><p class="readout" id="bench-answer" role="status"></p>`,
  );
  function fill() {
    const { c, row } = d.get(),
      i = +d.$('bench-gate').value,
      r = c.rules[i];
    d.$('bench-values').replaceChildren(
      ...r.fields.map((f, j) => {
        const l = d.el('label', f),
          v = d.el('input');
        l.className = 'dialog-field';
        v.type = 'number';
        v.min = '0';
        v.max = '10000000';
        v.step = '1';
        v.value = row.x[i][j];
        l.append(v);
        return l;
      }),
    );
    d.$('bench-answer').textContent = '';
  }
  d.onCase(({ c }) => {
    d.options(
      d.$('bench-gate'),
      c.rules.map((r, i) => [i, r.label]),
      '0',
    );
    fill();
  });
  d.listen('bench-gate', 'change', fill);
  d.listen('bench-reset', 'click', fill);
  d.listen('bench-run', 'click', () => {
    const st = d.get(),
      i = +d.$('bench-gate').value,
      r = st.c.rules[i];
    try {
      const q = revise(
        st,
        i,
        [...d.$('bench-values').querySelectorAll('input')].map((v) => v.valueAsNumber),
      ).report[i];
      d.$('bench-answer').textContent =
        `${q.ok ? 'Clear' : 'Hold'} · ${+(q.n / q.d).toFixed(3)} ${r.unit}; brief requires ${target(r, q.limit)}.`;
    } catch (e) {
      d.$('bench-answer').textContent = e.message;
    }
  });
}
