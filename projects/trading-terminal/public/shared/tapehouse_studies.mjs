import { studyReceipt } from './tapehouse_study_receipt.mjs';
import { $, esc, money, num, exportFile } from './tapehouse_shell.mjs';
import { plot } from './tapehouse_plot.mjs';
import { evidenceCSV } from './tapehouse_evidence.mjs';
let labs = [],
  current = null,
  turn = 0;
const code = (lab, n) => lab.prefix + '-' + String(n).padStart(4, '0');
const text = (id, v) => ($(id).textContent = v);
const linkID = () => new URLSearchParams(location.search).get('case') || 'D-0001';
const msg = (v) => text('message', v);
async function api(url, payload) {
  const r = await fetch(url, {
    credentials: 'omit',
    ...(payload === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || 'Scenario service unavailable.');
  return v;
}
function render(v) {
  current = v;
  const { id, lab, inputs, modified, report: r } = v;
  const n = Number(id.slice(2));
  $('experiment').hidden = false;
  msg('');
  $('study-nav').innerHTML = labs
    .map(
      (l) =>
        `<button data-lab="${l.key}" aria-current="${l.key === lab.key}">${esc(l.title)}</button>`,
    )
    .join('');
  text('badge', modified ? 'What if' : 'Reference');
  text(
    'state',
    modified
      ? `Unsaved counterfactual based on ${id}. No account or reference data changed.`
      : 'Verified reference. Changes run only when you press Compare.',
  );
  $('case-id').value = id;
  $('previous').disabled = n <= 1;
  $('next').disabled = n >= lab.count;
  $('workspace').href = '/' + lab.slug + '/';
  text('topic', id + ' / ' + lab.title);
  text('headline', r.headline);
  $('inputs').innerHTML = lab.fields
    .map(
      (f) =>
        `<label>${esc(f.label)}${f.options ? `<select data-input="${f.key}">${f.options.map((o) => `<option value="${esc(o.value)}" ${inputs[f.key] === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>` : `<input data-input="${f.key}" type="number" required step="1" min="${f.min}" max="${f.max}" value="${inputs[f.key]}">`}</label>`,
    )
    .join('');
  $('metrics').innerHTML = r.metrics
    .map(
      ([k, v, n]) =>
        `<div><small>${esc(k)}</small><strong>${esc(v)}</strong><em>${esc(n)}</em></div>`,
    )
    .join('');
  $('comparison').hidden = !modified;
  if (modified) {
    const label = (f, x) => f.options?.find((o) => o.value === x)?.label ?? String(x);
    text(
      'changed-inputs',
      lab.fields
        .filter((f) => v.baseline[f.key] !== inputs[f.key])
        .map(
          (f) => `${f.label}: ${label(f, v.baseline[f.key])} → ${label(f, inputs[f.key])}`,
        )
        .join(' · '),
    );
    $('paired').innerHTML =
      `<table><thead><tr><th>Measure</th><th>Reference ${esc(id)}</th><th>What if</th></tr></thead><tbody>${r.metrics
        .map(([label, value, note], k) => {
          const [, before, previousNote] = v.referenceMetrics[k];
          return `<tr><th scope="row">${esc(label)}</th><td>${esc(before)}<small>${esc(previousNote)}</small></td><td>${esc(value)}<small>${esc(note)}</small></td></tr>`;
        })
        .join('')}</tbody></table>`;
  } else {
    $('paired').replaceChildren();
    text('changed-inputs', '');
  }
  $('legend').innerHTML = r.chart.series.map((s) => `<span>${esc(s.name)}</span>`).join('');
  const format = (v) =>
    r.chart.unit === 'paise'
      ? money(Math.round(v))
      : r.chart.unit === 'bps'
        ? (v / 100).toFixed(2) + '%'
        : num(Math.round(v));
  plot($('curve'), {
    series: r.chart.series,
    labels: r.chart.labels,
    format,
    description: r.headline,
    readout: $('reading'),
  });
  const table = ({ headers, rows }) =>
    `<table><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  $('ledger').innerHTML = table(r.table);
  const marks = (r.witnesses ?? []).filter(
    (w) => Number.isInteger(w.row) && w.row >= 0 && w.row < r.table.rows.length,
  );
  $('witnesses').hidden = !marks.length;
  $('witnesses').innerHTML = marks
    .map((w) => `<button type="button" data-row="${w.row}">${esc(w.name)} ↧</button>`)
    .join('');
  $('attribution').hidden = !r.components;
  $('costs').innerHTML = r.components ? table(r.components) : '';
  $('notes').innerHTML = r.notes.map((x) => `<li>${esc(x)}</li>`).join('');
}
async function load(id, payload, historyMode = true) {
  const lab = labs.find((l) => l.prefix === id?.[0]);
  if (!/^[A-Z]-\d{4}$/.test(id) || !lab || +id.slice(2) < 1 || +id.slice(2) > lab.count) {
    msg('Unknown reference ID; choose a case in the published labs.');
    return;
  }
  const seq = ++turn;
  msg('Computing study…');
  $('apply').disabled = true;
  try {
    const v = await api('/api/studies/' + id + (payload ? '/compare' : ''), payload);
    if (seq !== turn) return;
    if (historyMode && current?.id !== id) {
      const u = new URL(location.href);
      u.searchParams.set('case', id);
      history.pushState(null, '', u);
    }
    render(v);
  } catch (e) {
    if (seq === turn) msg(e.message);
  } finally {
    if (seq === turn) $('apply').disabled = false;
  }
}
$('witnesses').onclick = (e) => {
  const el = e.target.closest('button[data-row]');
  if (!el) return;
  const row = $('ledger').querySelector('tbody')?.rows[Number(el.dataset.row)];
  if (row) {
    row.tabIndex = -1;
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
};
$('open-case').onsubmit = (e) => {
  e.preventDefault();
  load($('case-id').value.trim().toUpperCase());
};
$('rerun').onsubmit = (e) => {
  e.preventDefault();
  if (!current) return;
  const x = {};
  for (const f of current.lab.fields) {
    const el = $('inputs').querySelector(`[data-input="${f.key}"]`);
    x[f.key] = f.options
      ? f.options.find((o) => String(o.value) === el.value)?.value
      : el.valueAsNumber;
  }
  load(current.id, { inputs: x }, false);
};
$('reset').onclick = () => current && load(current.id, undefined, false);
for (const [b, k] of [
  ['previous', -1],
  ['next', 1],
])
  $(b).onclick = () => current && load(code(current.lab, Number(current.id.slice(2)) + k));
$('study-nav').onclick = (e) => {
  const el = e.target.closest('[data-lab]');
  if (el)
    load(
      code(
        labs.find((l) => l.key === el.dataset.lab),
        1,
      ),
    );
};
$('csv').onclick = () => {
  if (current)
    exportFile(
      `${current.id}-${current.modified ? 'what-if' : 'reference'}.csv`,
      evidenceCSV(current.report.table),
    );
};
$('cost-csv').onclick = () => {
  if (current?.report.components)
    exportFile(
      `${current.id}-${current.modified ? 'what-if' : 'reference'}-attribution.csv`,
      evidenceCSV(current.report.components),
    );
};
$('receipt').onclick = () => {
  if (current)
    exportFile(
      `${current.id}-${current.modified ? 'what-if' : 'reference'}-receipt.json`,
      JSON.stringify(studyReceipt(current), null, 2) + '\n',
      'application/json;charset=utf-8',
    );
};
window.addEventListener('popstate', () => load(linkID(), undefined, false));
try {
  const idx = await api('/api/studies');
  labs = idx.labs;
  text('shelf-size', num(idx.total) + ' reference experiments');
  if (
    !labs.some((l) => l.prefix === linkID()[0]) ||
    !/^\w-\d{4}$/.test(linkID()) ||
    Number(linkID().slice(2)) < 1 ||
    Number(linkID().slice(2)) > (labs.find((l) => l.prefix === linkID()[0])?.count ?? 0)
  ) {
    await load(code(labs[0], 1), undefined, false);
    msg('Unknown link. Showing the first available experiment.');
  } else await load(linkID(), undefined, false);
} catch (e) {
  msg(e.message);
}
