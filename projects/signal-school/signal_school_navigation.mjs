const bands = [
  ['review', 'Review'],
  ['lab', 'Workbench'],
  ['record', 'Notebook'],
  ['atlas', 'Atlas'],
];
const positions = {
  'practice-room': 'review',
  'bench-tools': 'lab',
  'counter-room': 'lab',
  'repair-room': 'lab',
  'transfer-room': 'lab',
  'claude-room': 'lab',
  'journal-room': 'record',
  'receipt-room': 'record',
  'report-room': 'record',
  'folio-room': 'record',
  'coverage-room': 'atlas',
  'capstone-room': 'atlas',
};
export function navigation(d) {
  const bar = d.el('div');
  bar.className = 'desk-nav';
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Evidence desk views');
  const review = document.querySelector('.review'),
    modules = d.$('modules'),
    panels = new Map(),
    buttons = [];
  review.before(bar);
  for (const [key, title] of bands) {
    const b = d.el('button', title),
      p = d.el('div');
    b.type = 'button';
    b.id = 'tab-' + key;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'view-' + key);
    p.id = 'view-' + key;
    p.className = 'desk-view';
    p.tabIndex = 0;
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', b.id);
    modules.before(p);
    panels.set(key, p);
    bar.append(b);
    buttons.push(b);
    b.onclick = () => select(key);
    b.onkeydown = (e) => {
      const j = buttons.indexOf(b),
        n = buttons.length;
      const next = {
        ArrowRight: (j + 1) % n,
        ArrowLeft: (j + n - 1) % n,
        Home: 0,
        End: n - 1,
      }[e.key];
      if (next !== undefined) {
        e.preventDefault();
        select(bands[next][0]);
        buttons[next].focus();
      }
    };
  }
  panels.get('review').append(review);
  for (const m of [...modules.children]) {
    const h = m.querySelector('h2');
    if (h) {
      h.id = m.id + '-title';
      m.setAttribute('aria-labelledby', h.id);
    }
    panels.get(positions[m.id] || 'lab').append(m);
  }
  modules.hidden = true;
  function select(key) {
    bands.forEach(([k], i) => {
      const on = k === key;
      panels.get(k).hidden = !on;
      buttons[i].setAttribute('aria-selected', String(on));
      buttons[i].tabIndex = on ? 0 : -1;
    });
  }
  d.onCase(() => select('review'));
  return select;
}
export const method = (op) =>
  ({
    sum: 'Add the two readings.',
    net: 'Subtract the second reading from the first.',
    min: 'Use the smaller of the two readings.',
    max: 'Use the larger of the two readings.',
    pct: 'Divide the included count by the total, then multiply by 100.',
    permille: 'Divide the included count by the total, then multiply by 1,000.',
    ratio: 'Divide the first reading by the second.',
    contrast: 'Use 100 × (light + 50) / (dark + 50) for the supplied linear luminances.',
    overlap: 'Use the later start and earlier end; if they do not overlap, use zero.',
  })[op];
