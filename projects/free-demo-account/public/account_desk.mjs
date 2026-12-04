import { $, Workspace, clock, money, tone, exportFile } from '/shared/tapehouse_shell.mjs';
import { plot } from '/shared/tapehouse_plot.mjs';
const ws = new Workspace('account');
let secretTimer,
  resetVersion = null;
function hideKey() {
  clearTimeout(secretTimer);
  $('private-key').value = '';
  $('key-box').hidden = true;
  $('reveal').textContent = 'Reveal demo key';
}
function render(s) {
  hideKey();
  $('guest').hidden = $('explore').hidden = !!s.desk;
  $('history').hidden = $('funded').hidden = !s.desk;
  $('owner').textContent = s.desk ? s.desk.alias : 'Practice capital';
  $('desk-id').textContent = s.desk ? s.desk.id : 'VIRTUAL INR ONLY';
  $('capital').textContent = money(s.account?.equity ?? s.capital, true);
  $('account-state').textContent = s.desk
    ? 'Connected · ' + s.scenarios[s.scene]
    : 'Guest preview';
  if (!s.account) return;
  const a = s.account;
  const metric = (name, value, label) =>
    `<div class="stat"><span class="eyebrow">${name}</span><strong>${value}</strong><small>${label}</small></div>`;
  $('metrics').innerHTML =
    metric('Available cash', money(a.free, true), 'Excludes reserved cash') +
    metric(
      'Realised P&L',
      `<span class="${tone(a.realised)}">${money(a.realised)}</span>`,
      'Closed share lots',
    ) +
    metric(
      'Unrealised P&L',
      `<span class="${tone(a.unrealised)}">${money(a.unrealised)}</span>`,
      'Open cost vs mark',
    ) +
    metric(
      'Paper fees',
      money(a.fees),
      `${a.fills.length} fill(s) · ${a.orders.length} order(s)`,
    );
  plot($('equity-chart'), {
    series: [
      { name: 'Equity', values: a.trail.map((p) => p.equity) },
      { name: 'Capital', values: a.trail.map(() => s.capital) },
    ],
    labels: a.trail.map((p) => clock(p.t)),
    format: (v) => money(Math.round(v)),
    description: 'Account equity vs opening paper capital',
    readout: $('equity-read'),
  });
  const slices = [
    ['Available cash', a.free, '#bff17b'],
    ['Reserved cash', a.locked, '#e5b978'],
    ['Holdings at mark', a.value, '#8bb7f2'],
  ];
  $('allocation').innerHTML = slices
    .map(
      ([, v, c]) =>
        `<i style="width:${(v / Math.max(1, a.equity)) * 100}%;background:${c}"></i>`,
    )
    .join('');
  $('allocation-rows').innerHTML = slices
    .map(
      ([n, v, c]) =>
        `<div class="alloc-row"><span><i style="background:${c}"></i>${n}</span><b>${money(v)}</b></div>`,
    )
    .join('');
  $('journal').innerHTML = a.fills.length
    ? `<table><thead><tr><th>IST</th><th>Symbol</th><th>Side × shares</th><th>Fill INR</th><th>Fee</th><th>Realised</th></tr></thead><tbody>${a.fills
        .slice()
        .reverse()
        .map(
          (f) =>
            `<tr><td>${clock(f.t)}</td><td>${f.symbol}</td><td class="${f.side === 'buy' ? 'up' : 'down'}">${f.side.toUpperCase()} × ${f.qty}</td><td class="num">${money(f.price)}</td><td>${money(f.fee)}</td><td>${money(f.realised)}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '<div class="empty"><strong>No fills yet</strong>A filled order creates a journal entry with its exact price and fee.</div>';
  $('download').disabled = !a.fills.length;
}
$('create').onclick = () => ws.auth();
$('connect').onclick = () => ws.auth('connect');
$('reveal').onclick = () => {
  if (!$('key-box').hidden) {
    hideKey();
    return;
  }
  $('private-key').value = ws.key;
  $('key-box').hidden = false;
  $('reveal').textContent = 'Hide key';
  secretTimer = setTimeout(hideKey, 45000);
};
$('copy-key').onclick = async () => {
  try {
    await navigator.clipboard.writeText(ws.key);
    ws.note('Demo key copied. Keep it private.');
  } catch {
    $('private-key').focus();
    $('private-key').select();
    ws.note('Key selected. Copy it manually.');
  }
};
$('logout').onclick = async () => {
  hideKey();
  ws.forget();
  await ws.refresh();
  ws.note('Signed out on this browser. Your server-side desk was not deleted.');
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideKey();
});
$('download').onclick = async () => {
  try {
    const r = await fetch('/api/fills.csv', { headers: { 'X-Tapehouse-Key': ws.key } });
    if (!r.ok) throw Error('Reconnect to export your journal.');
    exportFile('tapehouse-fills.csv', await r.text());
  } catch (e) {
    ws.note(e.message, true);
  }
};
$('reset-open').onclick = () => {
  resetVersion = ws.state.desk.version;
  $('reset-word').value = '';
  $('reset').disabled = true;
  $('new-scene').value = ws.state.scene;
  $('reset-dialog').showModal();
};
$('reset-close').onclick = () => $('reset-dialog').close();
$('reset-word').oninput = () => ($('reset').disabled = $('reset-word').value !== 'RESET');
$('reset').onclick = async () => {
  if ($('reset-word').value !== 'RESET') return;
  const ok = await ws.command(
    { type: 'reset', scene: $('new-scene').value, confirm: 'RESET' },
    resetVersion,
  );
  $('reset-dialog').close();
  if (ok) ws.note('New session funded. Watchlist and saved plan kept.');
};
ws.on(render);
await ws.refresh();
