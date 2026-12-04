import { locate } from './tapehouse_books.mjs';
const escape = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function worksheet(cards) {
  if (
    !Array.isArray(cards) ||
    !cards.length ||
    cards.length > 8 ||
    new Set(cards.map((c) => c.q.id)).size !== cards.length
  )
    throw Error('Select one to eight distinct cases.');
  const questions = [],
    keys = [];
  for (const { q, s } of cards) {
    locate(q.id);
    const id = escape(q.id);
    questions.push(
      `<article id="${id}"><small>${id} / ${escape(q.topic)}</small><h2>${escape(q.headline)}</h2><p><b>${escape(q.ask)}</b></p><dl>${q.facts.map(([k, v]) => `<dt>${escape(k)}</dt><dd>${escape(v)}</dd>`).join('')}</dl><table><thead><tr>${q.data.headers.map((h) => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${q.data.rows.map((r) => `<tr>${r.map((v) => `<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><p>${q.choices.length ? q.choices.map((o) => '□ ' + escape(o.label)).join(' &nbsp; ') : 'Realised P&amp;L in INR: __________________'}</p><p class="line">Reasoning:</p></article>`,
    );
    keys.push(
      `<article><small>${id} / WORKED KEY</small><h2>${escape(s.label)}</h2><ol>${s.steps.map((t) => `<li>${escape(t)}</li>`).join('')}</ol></article>`,
    );
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tapehouse · practice packet</title><style>*{box-sizing:border-box}body{font:15px/1.5 system-ui,sans-serif;color:#19251e;background:#f3f5ea;max-width:860px;padding:18px;margin:auto}h1,h2{letter-spacing:-.04em}small{font:600 11px ui-monospace,monospace;color:#466548;letter-spacing:.08em}article,header{background:#fffef9;border:1px solid #b5c5b4;border-radius:7px;padding:18px;margin:10px 0}dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px}dd{margin:0;font-weight:600}table{border-collapse:collapse;width:100%;font:12px/1.55 ui-monospace,monospace}th,td{text-align:left;border-bottom:1px solid #ccd8c9;padding:3px}th{background:#e7efdf}.line{padding-bottom:25px;border-bottom:1px dotted #7c887b}.key{margin-top:68px;border-top:3px solid #68836a}a{color:#264d32}@media print{body{background:white;max-width:none;padding:0}article{break-inside:avoid;border:0;border-top:1px solid}header a{display:none}.key{break-before:page}th{color:black}}</style></head><body><header><small>TAPEHOUSE / PRINT LAB</small><h1>Decision worksheet</h1><p>${cards.length} fictional exercise(s). Write your decision first. The worked key is in a separate section. Use your browser’s Print command for PDF or paper.</p><a href="#key">Jump to answer key</a></header><main>${questions.join('')}<section class="key" id="key"><h1>Worked answer key</h1>${keys.join('')}</section></main><footer>Educational paper data · no account, network, script, real trades or financial advice.</footer></body></html>`;
}
