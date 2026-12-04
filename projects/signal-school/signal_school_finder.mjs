export function find(courses, query, group = '') {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean),
    found = [];
  for (const c of courses) {
    if (group && c.group !== group) continue;
    for (const m of c.missions) {
      const hay = [
        c.title,
        c.group,
        c.purpose,
        m.name,
        m.brief,
        ...c.rules.map((r) => r.label),
      ]
        .join(' ')
        .toLowerCase();
      if (words.every((w) => hay.includes(w))) found.push([c, m]);
    }
  }
  return found;
}
export function finderDesk(d) {
  d.$('course-filter').insertAdjacentHTML(
    'beforeend',
    `<button id="find-open" type="button">⌕ Find a brief</button>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="finder" aria-labelledby="find-heading"><div class="line-head"><h2 id="find-heading">Brief finder</h2><button id="find-close">Close</button></div><label class="dialog-field">Words in the brief or gates<input type="search" id="find-words" maxlength="80" placeholder="Try ‘caption’"></label><label class="dialog-field">Discipline<select id="find-group"></select></label><p class="help" id="find-count" role="status"></p><div id="find-results"></div></dialog>`,
  );
  d.options(
    d.$('find-group'),
    [
      ['', 'All disciplines'],
      ...[...new Set(d.courses().map((c) => c.group))].map((x) => [x, x]),
    ],
    '',
  );
  function search() {
    const matches = find(d.courses(), d.$('find-words').value, d.$('find-group').value);
    d.$('find-count').textContent = `${matches.length} matching briefs`;
    d.$('find-results').replaceChildren(
      ...matches.map(([c, m]) => {
        const b = d.el('button', m.name),
          s = d.el('small', c.title);
        b.append(s);
        b.onclick = async () => {
          await d.open(c.id, m.id, 1);
          d.$('finder').close();
        };
        return b;
      }),
    );
  }
  d.listen('find-words', 'input', search);
  d.listen('find-group', 'change', search);
  d.listen('find-open', 'click', () => {
    search();
    d.$('finder').showModal();
    d.$('find-words').focus();
  });
  d.listen('find-close', 'click', () => d.$('finder').close());
}
