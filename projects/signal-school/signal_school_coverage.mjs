import { evaluate, holds } from './signal_school_engine.mjs';
export function indexPack(c, m, rows) {
  const keys = c.rules.map((r) => r.id),
    masks = rows.map((r) =>
      holds(evaluate(c, m, r.x)).reduce((bits, id) => bits | (1 << keys.indexOf(id)), 0),
    );
  return {
    keys,
    masks,
    profiles: new Set(masks).size,
    match(yes, no) {
      if ((yes & no) !== 0) throw Error('One gate cannot be both held and clear.');
      return rows.filter((r, i) => (masks[i] & yes) === yes && (masks[i] & no) === 0);
    },
  };
}
export function coverageDesk(d) {
  const s = d.module(
    'coverage-room',
    'Coverage atlas',
    'Inspect the reference corpus, not a real-world incident rate. Pick two gates to find all cases with one held and the other clear.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    `<div class="raw-fields"><label class="dialog-field">Held gate<select id="cover-held"></select></label><label class="dialog-field">Clear gate<select id="cover-clear"></select></label></div><p class="readout" id="cover-read" role="status"></p><label class="dialog-field">Matching case<select id="cover-cases"></select></label><button id="cover-open">Inspect case</button>`,
  );
  let last = '',
    index;
  function refresh() {
    const a = +d.$('cover-held').value,
      b = +d.$('cover-clear').value;
    const matches = a === b ? [] : index.match(1 << a, 1 << b);
    d.$('cover-read').textContent =
      a === b
        ? 'Choose two different gates.'
        : `${index.profiles} distinct decision profiles · ${matches.length} match this combination.`;
    d.options(
      d.$('cover-cases'),
      matches.map((r) => [r.id, r.id]),
      matches[0]?.id ?? '',
    );
    d.$('cover-open').disabled = !matches.length;
  }
  d.onCase(({ c, m, rows }) => {
    if (last === c.id + '.' + m.id) return;
    last = c.id + '.' + m.id;
    index = indexPack(c, m, rows);
    const opts = c.rules.map((r, i) => [i, r.label]);
    d.options(d.$('cover-held'), opts, '0');
    d.options(d.$('cover-clear'), opts, '1');
    refresh();
  });
  d.listen('cover-held', 'change', refresh);
  d.listen('cover-clear', 'change', refresh);
  d.listen('cover-open', 'click', () => {
    const [c, m, n] = d.$('cover-cases').value.split('.');
    return d.open(c, m, +n);
  });
}
