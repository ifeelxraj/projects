import { $, Workspace, money, exportFile } from '/shared/tapehouse_shell.mjs';
import { plot } from '/shared/tapehouse_plot.mjs';
import { sample, paise, projectPlan, csvPlan, validatePlan } from './finance_runway.mjs';
const ws = new Workspace('finance');
let current = null;
const amounts = [
  'opening',
  'income',
  'essential',
  'flex',
  'cut',
  'reserve',
  'goal',
  'oneOff',
];
function load(p) {
  for (const id of amounts) $(id).value = (p[id] / 100).toFixed(2);
  for (const id of ['oneOffMonth', 'months']) $(id).value = String(p[id]);
  calc();
}
function cashMonth(k) {
  return k === null ? 'Not in horizon' : k === 0 ? 'At opening' : 'Month ' + k;
}
function metric(label, v, note) {
  return `<div class="stat"><span class="eyebrow">${label}</span><strong>${v}</strong><small>${note}</small></div>`;
}
function calc() {
  try {
    const plan = Object.fromEntries(amounts.map((id) => [id, paise($(id).value.trim())]));
    plan.oneOffMonth = Number($('oneOffMonth').value);
    plan.months = Number($('months').value);
    const r = projectPlan(plan);
    current = r.plan;
    $('slider').value = plan.flex ? String(Math.round((100 * plan.cut) / plan.flex)) : 0;
    $('cut-label').textContent =
      `${$('slider').value}% of flexible spending · no investment return assumed.`;
    $('plan-error').textContent = '';
    $('save').disabled = $('csv').disabled = false;
    $('horizon').textContent = plan.months + ' months';
    $('metrics').innerHTML =
      metric('Base ending', money(r.base.end, true), 'Before spending cut') +
      metric('Adjusted ending', money(r.alternative.end, true), 'After spending cut') +
      metric(
        'Difference',
        money(r.alternative.end - r.base.end, true),
        'Over full horizon',
      ) +
      metric(
        'Adjusted goal',
        cashMonth(r.alternative.goalMonth),
        'First reach above reserve',
      );
    plot($('path'), {
      series: [
        { name: 'Adjusted', values: r.alternative.rows.map((x) => x.balance) },
        { name: 'Base', values: r.base.rows.map((x) => x.balance) },
        { name: 'Reserve', values: r.base.rows.map(() => plan.reserve) },
      ],
      labels: r.base.rows.map((r) => (r.month ? 'M' + r.month : 'Opening')),
      format: (n) => money(Math.round(n), true),
      description: 'Monthly baseline and adjusted cash balances against the reserve',
      readout: $('readout'),
    });
    $('goal-summary').textContent =
      `Base goal: ${cashMonth(r.base.goalMonth)}. Adjusted goal: ${cashMonth(r.alternative.goalMonth)}. First adjusted reserve breach: ${r.alternative.breach === null ? 'none' : cashMonth(r.alternative.breach)}. This is a projection, not a promised return.`;
    $('ledger').innerHTML =
      `<table><thead><tr><th>Month</th><th>One-off</th><th>Base net</th><th>Adjusted net</th><th>Base balance</th><th>Adjusted balance</th></tr></thead><tbody>${r.base.rows.map((a, i) => `<tr class="${a.outlay ? 'outlay' : ''}"><td>${i || 'Opening'}</td><td>${money(a.outlay)}</td><td>${money(a.net)}</td><td>${money(r.alternative.rows[i].net)}</td><td>${money(a.balance)}</td><td>${money(r.alternative.rows[i].balance)}</td></tr>`).join('')}</tbody></table>`;
  } catch (e) {
    current = null;
    $('plan-error').textContent = e.message + ' Showing last valid projection.';
    $('save').disabled = $('csv').disabled = true;
  }
}
for (const id of [...amounts, 'oneOffMonth', 'months']) $(id).oninput = calc;
$('slider').oninput = () => {
  try {
    const value = Math.round(
      (paise($('flex').value.trim()) * Number($('slider').value)) / 100,
    );
    $('cut').value = (value / 100).toFixed(2);
    calc();
  } catch {
    calc();
  }
};
$('save').onclick = async () => {
  if (current && (await ws.command({ type: 'plan', plan: current })))
    ws.note('Plan saved. Paper trading balances did not change.');
};
$('load').onclick = () => {
  if (ws.state?.plan) {
    load(ws.state.plan);
    ws.note('Saved plan loaded.');
  }
};
$('example').onclick = () => load(sample);
$('seed').onclick = () => {
  if (!ws.state?.account) {
    ws.auth();
    return;
  }
  $('opening').value = (ws.state.account.free / 100).toFixed(2);
  calc();
  ws.note('Available paper cash copied as an assumption. No funds moved.');
};
$('csv').onclick = () => {
  if (current) exportFile('tapehouse-cash-flow.csv', csvPlan(current));
};
let first = true;
ws.on((s) => {
  $('load').disabled = !s.plan;
  $('saved-note').textContent = s.desk
    ? s.plan
      ? 'This desk has a saved plan. Changes are not autosaved.'
      : 'No plan saved to this desk yet.'
    : 'Guest plan · only an explicit save writes assumptions to a demo account.';
  if (first && s.plan) load(s.plan);
  first = false;
});
load(sample);
await ws.refresh();

// A deep link proposes public assumptions; even a signed-in desk is never overwritten automatically.
const caseID = new URLSearchParams(location.search).get('case');
if (caseID && /^F-\d{4}$/.test(caseID)) {
  try {
    const resp = await fetch('/api/fieldbook/' + caseID, { credentials: 'omit' });
    if (!resp.ok) throw Error('Practice case not available.');
    const q = await resp.json();
    if (q.id !== caseID || q.slug !== 'finance') throw Error('Not a finance worksheet.');
    const draft = validatePlan({ ...q.handoff.plan, cut: q.handoff.cap });
    $('practice-proposal').textContent =
      `${caseID}: ${q.headline}. Test the monthly cap of ${money(draft.cut)} without saving.`;
    $('practice-import').hidden = false;
    $('apply-practice').onclick = () => {
      load(draft);
      ws.note('Practice inputs copied into the draft. Saved plan and cash did not change.');
    };
  } catch (e) {
    ws.note(e.message, true);
  }
}
