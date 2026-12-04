import {
  $,
  Workspace,
  clock,
  money,
  num,
  pct,
  tone,
  spark,
  esc,
} from '/shared/tapehouse_shell.mjs';
import { plot } from '/shared/tapehouse_plot.mjs';
const w = new Workspace('market');
let only = false;
const sym = (s) => s.replace(/[^A-Z]/g, '');
function screen(s) {
  if (!s) return;
  const query = $('search').value.toLowerCase().trim(),
    sector = $('filter-sector').value,
    mode = $('sort').value;
  const rows = s.rows
    .filter(
      (r) =>
        (!only || s.watch.includes(r.symbol)) &&
        (sector === 'All sectors' || sector === r.sector) &&
        [r.symbol, r.name, r.sector].join(' ').toLowerCase().includes(query),
    )
    .sort((a, b) =>
      mode === 'return'
        ? b.bps - a.bps
        : mode === 'lag'
          ? a.bps - b.bps
          : mode === 'volume'
            ? b.volume - a.volume
            : a.symbol.localeCompare(b.symbol),
    );
  $('results').textContent = `${rows.length} / ${s.rows.length} names`;
  $('only-watch').setAttribute('aria-pressed', String(only));
  $('screen').innerHTML = rows.length
    ? `<table><thead><tr><th>Watch</th><th>Instrument</th><th>Sector</th><th>Last</th><th>Change</th><th>Session trace</th><th>Day range</th><th>Volume</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.symbol === s.symbol ? 'selected' : ''}"><td><button class="star" data-star="${r.symbol}" aria-label="Watch ${r.symbol}" aria-pressed="${s.watch.includes(r.symbol)}">${s.watch.includes(r.symbol) ? '★' : '☆'}</button></td><td><button class="ticker-btn" data-inspect="${r.symbol}">${r.symbol}<small>${r.name}</small></button></td><td class="muted">${r.sector}</td><td class="num">${money(r.price)}</td><td class="num ${tone(r.bps)}">${pct(r.bps)}</td><td><span class="mini-trace ${tone(r.bps)}">${spark(r.spark)}</span></td><td class="num small">${money(r.low)} – ${money(r.high)}</td><td class="num">${num(r.volume)}</td><td><a class="trade-link" href="/trading-terminal/?symbol=${sym(r.symbol)}">Trade ↗</a></td></tr>`).join('')}</tbody></table>`
    : '<div class="empty"><strong>No matching equities</strong>Change the search or sector, or turn off the watchlist filter.</div>';
}
function render(s) {
  const sectors = [...new Set(s.rows.map((r) => r.sector))];
  if ($('filter-sector').options.length === 1)
    for (const k of sectors) $('filter-sector').add(new Option(k, k));
  $('map').innerHTML = sectors
    .map((k) => {
      const names = s.rows.filter((r) => r.sector === k),
        bps = Math.round(names.reduce((n, r) => n + r.bps, 0) / names.length);
      return `<button data-sector="${k}" class="tile ${tone(bps)}" aria-pressed="${$('filter-sector').value === k}"><span>${k}</span><b>${pct(bps)}</b><small>${names.map((r) => r.symbol).join(' · ')}</small></button>`;
    })
    .join('');
  const r = s.rows.find((r) => r.symbol === s.symbol);
  $('line-symbol').textContent = s.symbol + ' / INR';
  $('legend-symbol').textContent = r.name;
  plot($('compare'), {
    series: [
      { name: r.symbol, values: s.bars.map((b) => Math.round(10000 * (b.c / r.base - 1))) },
      { name: 'Paper 8', values: s.basket },
    ],
    labels: s.bars.map((b) => clock(b.t)),
    format: (v) => pct(Math.round(v)),
    description: 'Instrument vs equally weighted fictional market return',
    readout: $('line-read'),
  });
  screen(s);
  $('news').innerHTML = s.news
    .map(
      (n) =>
        `<article><time>${n.time} IST</time><div><b>${n.title}</b><p>${n.body}</p></div><span class="tag">${n.sector}</span></article>`,
    )
    .join('');
}
$('map').onclick = (e) => {
  const b = e.target.closest('[data-sector]');
  if (b) {
    $('filter-sector').value =
      $('filter-sector').value === b.dataset.sector ? 'All sectors' : b.dataset.sector;
    render(w.state);
  }
};
$('search').oninput = () => screen(w.state);
$('sort').onchange = () => screen(w.state);
$('filter-sector').onchange = () => render(w.state);
$('only-watch').onclick = () => {
  if (!w.key) {
    w.auth();
    return;
  }
  only = !only;
  screen(w.state);
};
$('screen').onclick = async (e) => {
  const a = e.target.closest('[data-star]'),
    b = e.target.closest('[data-inspect]');
  if (a) {
    const symbol = a.dataset.star;
    await w.command({ type: 'watch', symbol, on: !w.state.watch.includes(symbol) });
  }
  if (b) await w.select(b.dataset.inspect);
};
w.controls();
w.on(render);
await w.refresh();
