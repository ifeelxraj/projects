import { worksheet } from './tapehouse_worksheet.mjs';
import { blank, restore, togglePin, recordAttempt } from './tapehouse_notebook.mjs';
import { casePlot } from './tapehouse_case_plot.mjs';
import { evidenceCSV } from './tapehouse_evidence.mjs';
import { $, esc, exportFile } from './tapehouse_shell.mjs';
import { BOOKS, PER_BOOK, codeAt, locate } from './tapehouse_books.mjs';
const initial = () => new URLSearchParams(location.search).get('case') || 'F-0001';
let current = null,
  seq = 0,
  grading = false;
const table = (d) =>
  `<table><thead><tr>${d.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${d.rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
async function api(id, answer = undefined) {
  const isGrade = answer !== undefined,
    r = await fetch(
      '/api/fieldbook/' + encodeURIComponent(id) + (isGrade ? '/grade' : ''),
      isGrade
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answer }),
            credentials: 'omit',
          }
        : { credentials: 'omit' },
    );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || 'Practice service unavailable.');
  return data;
}
function nav(id) {
  const l = locate(id);
  $('books').innerHTML = BOOKS.map(
    (b, i) =>
      `<button class="book-link" data-first="${codeAt(b, 1)}" aria-current="${b === l.book}"><i>0${i + 1}</i><div><b>${esc(b.title)}</b><small>${esc(b.topic)} · 6,240</small></div><span>↗</span></button>`,
  ).join('');
  $('prev').disabled = l.n === 1;
  $('next').disabled = l.n === PER_BOOK;
}
const notebookKey = 'tapehouse.fieldbooks.notebook.v1';
let mem = blank();
try {
  const text = localStorage.getItem(notebookKey);
  if (text) {
    mem = restore(text);
    $('keep-notes').checked = true;
  }
} catch {}
function notebook(write = false) {
  if (write) {
    try {
      if ($('keep-notes').checked) localStorage.setItem(notebookKey, JSON.stringify(mem));
      else localStorage.removeItem(notebookKey);
    } catch {
      $('keep-notes').checked = false;
      $('status').textContent = 'Storage blocked: notebook is available in this tab only.';
    }
  }
  $('pin-count').textContent = mem.pins.length + ' pinned';
  const pool = (label, ids) =>
    `<div class="queue"><span class="eyebrow">${label} · ${ids.length}</span><div>${ids.length ? ids.map((id) => `<button data-study="${id}">${id}</button>`).join('') : '<small>None yet</small>'}</div></div>`;
  $('notebook').innerHTML =
    pool('Pinned', mem.pins) +
    pool(
      'Try again',
      mem.attempts.filter((a) => !a.ok).map((a) => a.id),
    );
  $('clear-notes').disabled = !mem.pins.length && !mem.attempts.length;
  if (current) {
    const on = mem.pins.includes(current.id);
    $('pin').textContent = on ? 'Pinned ★' : 'Pin case ☆';
    $('pin').setAttribute('aria-pressed', String(on));
  }
}
$('notebook').onclick = (e) => {
  const b = e.target.closest('[data-study]');
  if (b) show(b.dataset.study);
};
$('keep-notes').onchange = () => notebook(true);
$('pin').onclick = () => {
  if (current)
    try {
      mem = togglePin(mem, current.id);
      notebook(true);
    } catch (e) {
      $('status').textContent = e.message;
    }
};
$('clear-notes').onclick = () => {
  if (confirm('Clear pinned cases and results on this browser?')) {
    mem = blank();
    notebook(true);
  }
};
notebook();
function paint(q) {
  current = q;
  notebook();
  const l = locate(q.id);
  nav(q.id);
  $('sheet').hidden = false;
  $('code').value = q.id;
  $('case-id').textContent = q.id + ' / ' + l.book.title;
  $('topic').textContent = q.topic + ' · Fictional case';
  $('headline').textContent = q.headline;
  $('facts').innerHTML = q.facts
    .map(([k, v]) => `<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`)
    .join('');
  $('evidence').innerHTML = table(q.data);
  $('ask').textContent = q.ask;
  $('hint').textContent = q.hint;
  $('answers').innerHTML = q.choices.length
    ? `<div class="choice-grid">${q.choices.map((o) => `<label class="choice"><input type="radio" name="choice" value="${esc(o.value)}">${esc(o.label)}</label>`).join('')}</div>`
    : '<label>Realised P&L · INR<input id="amount" inputmode="text" placeholder="e.g. -6.50" autocomplete="off"></label>';
  $('result').hidden = true;
  $('trace').replaceChildren();
  $('visual').replaceChildren();
  casePlot($('visual'), q.chart, q.headline + ' evidence');
  $('status').textContent = '';
  $('check').disabled = $('reveal').disabled = false;
  const dest = new URL(q.handoff.path, location.origin);
  if (q.handoff.symbol) dest.searchParams.set('symbol', q.handoff.symbol);
  if (l.book.prefix === 'F') dest.searchParams.set('case', q.id);
  $('handoff').innerHTML =
    `<a href="${esc(dest.pathname + dest.search)}">${l.book.prefix === 'F' ? 'Try assumptions in the finance planner' : 'Open ' + esc(l.book.topic) + ' workspace'} ↗</a>`;
}
async function show(id, write = true) {
  let l;
  try {
    l = locate(id);
  } catch (e) {
    $('status').textContent = e.message;
    return;
  }
  const run = ++seq;
  grading = false;
  $('sheet').hidden = true;
  current = null;
  nav(id);
  $('case-id').textContent = id;
  $('status').textContent = 'Opening checked case…';
  try {
    const q = await api(id);
    if (run !== seq) return;
    if (write) {
      const u = new URL(location.href);
      u.searchParams.set('case', id);
      history.pushState(null, '', u);
    }
    paint(q);
  } catch (e) {
    if (run === seq) $('status').textContent = e.message + ' Try opening the case again.';
  }
}
async function review(answer) {
  if (!current || grading) return;
  const { id } = current,
    run = seq;
  grading = true;
  $('status').textContent = '';
  $('check').disabled = $('reveal').disabled = true;
  try {
    const r = await api(id, answer);
    if (run !== seq) return;
    mem = recordAttempt(mem, id, r.correct);
    notebook(r.correct !== null);
    $('verdict').textContent =
      r.correct === null
        ? 'Worked example'
        : r.correct
          ? 'Correct decision'
          : 'Review the evidence';
    $('outcome').textContent = r.solution.label;
    $('steps').innerHTML = r.solution.steps.map((t) => `<li>${esc(t)}</li>`).join('');
    $('trace').innerHTML = r.solution.data
      ? `<details><summary>Inspect supporting ledger</summary><div class="table-wrap">${table(r.solution.data)}</div></details>`
      : '';
    casePlot($('trace'), r.solution.chart, 'Tested balance against the required floor');
    $('result').hidden = false;
    $('result').focus({ preventScroll: true });
  } catch (e) {
    if (run === seq) $('status').textContent = e.message;
  } finally {
    if (run === seq) {
      grading = false;
      $('check').disabled = $('reveal').disabled = false;
    }
  }
}
$('books').onclick = (e) => {
  const b = e.target.closest('[data-first]');
  if (b) show(b.dataset.first);
};
$('lookup').onsubmit = (e) => {
  e.preventDefault();
  show($('code').value.trim().toUpperCase());
};
for (const [k, delta] of [
  ['prev', -1],
  ['next', 1],
])
  $(k).onclick = () => {
    if (current) {
      const l = locate(current.id);
      show(codeAt(l.book, l.n + delta));
    }
  };
$('shuffle').onclick = () => {
  const l = locate(current?.id || 'F-0001');
  show(codeAt(l.book, 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % PER_BOOK)));
};
$('answer-form').onsubmit = (e) => {
  e.preventDefault();
  if (!current) return;
  const answer = current.choices.length
    ? document.querySelector('[name=choice]:checked')?.value
    : $('amount').value;
  if (!answer?.trim()) {
    $('status').textContent = 'Choose an outcome or enter an amount first.';
    return;
  }
  review(answer);
};
$('reveal').onclick = () => review(null);
window.addEventListener('popstate', () => show(initial(), false));
nav('F-0001');
await show(initial(), false);

$('download-evidence').onclick = () => {
  if (current) exportFile(current.id + '-evidence.csv', evidenceCSV(current.data));
};

$('packet').onclick = async () => {
  const ids = mem.pins.length ? mem.pins.slice(0, 8) : current ? [current.id] : [];
  if (!ids.length) return;
  const button = $('packet');
  button.disabled = true;
  try {
    const cards = await Promise.all(
      ids.map(async (id) => {
        const [q, r] = await Promise.all([api(id), api(id, null)]);
        return { q, s: r.solution };
      }),
    );
    exportFile('Tapehouse-worksheet.html', worksheet(cards), 'text/html;charset=utf-8');
    $('status').textContent =
      `Exported ${cards.length} exercise(s) with a separate worked key. Notebook results were not changed.`;
  } catch (e) {
    $('status').textContent = e.message;
  } finally {
    button.disabled = false;
  }
};
