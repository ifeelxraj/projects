import { evaluate, target } from './signal_school_engine.mjs';
export function transfer(st, to) {
  const alt = st.c.missions.find((m) => m.id === to);
  if (!alt) throw Error('Choose another brief from this course.');
  const a = evaluate(st.c, st.m, st.row.x),
    b = evaluate(st.c, alt, st.row.x);
  return {
    alt,
    rows: a.map((v, i) => ({
      r: st.c.rules[i],
      old: v,
      next: b[i],
      changed: v.ok !== b[i].ok,
    })),
  };
}
export function transferDesk(d) {
  const s = d.module(
    'transfer-room',
    'Transfer the brief',
    'Keep exactly the same evidence. See which gate decisions change under another named project’s limits.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<label class="dialog-field">Compare against<select id="transfer-to"></select></label><button id="transfer-run">Compare budgets</button><div id="transfer-out" role="status" class="help"></div>',
  );
  function show() {
    const { alt, rows } = transfer(d.get(), d.$('transfer-to').value),
      diff = rows.filter((r) => r.changed),
      area = d.$('transfer-out');
    area.replaceChildren(
      d.el('p', `${alt.name}: ${diff.length} of seven decisions change.`),
    );
    for (const { r, old, next } of diff)
      area.append(
        d.el(
          'p',
          `${r.label}: ${target(r, old.limit)} → ${target(r, next.limit)}. ${old.ok ? 'Clear' : 'Hold'} → ${next.ok ? 'clear' : 'hold'}.`,
        ),
      );
  }
  d.onCase(({ c, m }) => {
    const opts = c.missions.filter((x) => x.id !== m.id).map((m) => [m.id, m.name]);
    d.options(d.$('transfer-to'), opts, opts[0][0]);
    d.$('transfer-out').replaceChildren();
  });
  d.listen('transfer-to', 'change', () => d.$('transfer-out').replaceChildren());
  d.listen('transfer-run', 'click', show);
}
