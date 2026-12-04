import { evaluate, holds } from './signal_school_engine.mjs';
export function applyRepairs({ c, m, row }, selected) {
  const x = row.x.map((v) => [...v]);
  if (!Array.isArray(selected) || new Set(selected).size !== selected.length)
    throw Error('Select each repair once.');
  for (const k of selected) {
    const patch = row.repairs.find(([i]) => c.rules[i].id === k);
    if (!patch) throw Error('Repair is outside this hold set.');
    x[patch[0]] = [...patch[1]];
  }
  return { x, remaining: holds(evaluate(c, m, x)) };
}
export function repairDesk(d) {
  const s = d.module(
    'repair-room',
    'Repair planner',
    'After checking your review, try a combination of documented fixes. Each fixes one independent gate; none rewrites the original case.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<div id="repair-list"></div><button id="repair-apply" disabled>Test selected repairs</button><p class="readout" id="repair-answer" role="status"></p>',
  );
  function close() {
    d.$('repair-list').replaceChildren();
    d.$('repair-answer').textContent = 'Check your review to unlock the repair evidence.';
    d.$('repair-apply').disabled = true;
  }
  d.onCase(close);
  d.onGrade(() => {
    const { c, row } = d.get();
    d.$('repair-list').replaceChildren(
      ...row.repairs.map(([i, v]) => {
        const r = c.rules[i],
          label = d.el('label'),
          check = d.el('input');
        check.type = 'checkbox';
        check.value = r.id;
        label.append(
          check,
          document.createTextNode(
            ' ' + r.label + ' — ' + r.repair + ' Proposed readings: ' + v.join(' / ') + '.',
          ),
        );
        return label;
      }),
    );
    d.$('repair-answer').textContent = row.repairs.length
      ? 'Select one or more proposed repairs.'
      : 'All gates already clear; no changes needed.';
    d.$('repair-apply').disabled = !row.repairs.length;
  });
  d.listen('repair-apply', 'click', () => {
    const result = applyRepairs(
      d.get(),
      [...d.$('repair-list').querySelectorAll(':checked')].map((x) => x.value),
    );
    d.$('repair-answer').textContent = result.remaining.length
      ? 'Still on hold: ' + result.remaining.join(', ') + '.'
      : 'All seven gates clear with the selected repairs.';
  });
}
