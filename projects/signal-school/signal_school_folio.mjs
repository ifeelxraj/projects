import { evaluate, target } from './signal_school_engine.mjs';
const plates = {
  Creative: ['orbit-gather', 'apricot'],
  Defensive: ['vault-gather', 'linen'],
  Engineering: ['loom-relay', 'cobalt'],
  Design: ['pleat-unfold', 'rose'],
  Research: ['facet-settle', 'lilac'],
  Sustainability: ['swell-tide', 'lagoon'],
  Together: ['knot-gather', 'moss'],
};
export function folio(st) {
  const { c, m, row } = st,
    [score, paper] = plates[c.group],
    q = evaluate(c, m, row.x);
  const scene = (eyebrow, title, body, layout, trigger) => ({
    score,
    paper,
    ms: 3200,
    power: 72,
    eyebrow,
    title,
    body,
    layout,
    trigger,
  });
  return {
    version: 1,
    name: m.name + ' / Evidence study',
    scenes: [
      scene('SIGNAL SCHOOL / ' + c.group, m.name, m.brief, 'poster', 'load'),
      ...q.map((g, i) => {
        const r = c.rules[i];
        return scene(
          `GATE ${i + 1} / ${g.ok ? 'CLEAR' : 'HOLD'}`,
          r.label,
          `Measured ${+(g.n / g.d).toFixed(3)} ${r.unit}; requires ${target(r, g.limit)}. ${g.ok ? r.why : r.repair}`,
          i % 2 ? 'mirror' : 'split',
          'still',
        );
      }),
    ],
  };
}
export function folioDesk(d) {
  const s = d.module(
    'folio-room',
    'Motion lesson',
    'Turn this checked case into an eight-section Phasepress working file. Import it in Phasepress to edit the plates and export a standalone teaching site.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<button class="tool-open" id="folio-export" disabled>Download Phasepress project</button>',
  );
  d.onCase(() => (d.$('folio-export').disabled = true));
  d.onGrade(() => (d.$('folio-export').disabled = false));
  d.listen('folio-export', 'click', () => {
    const st = d.get();
    d.download(
      st.row.id + '.phasepress.json',
      JSON.stringify(folio(st), null, 2),
      'application/json',
    );
  });
}
