// Portable study editions have no server, bank account or runtime fetch. Each file inflates just one 80-case chapter at a time.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { FieldbookStore } from '../projects/trading-terminal/trading_terminal_fieldbook_store.mjs';
import {
  question,
  solution,
} from '../projects/trading-terminal/trading_terminal_fieldbook_lesson.mjs';
import {
  BOOKS,
  PER_BOOK,
  PER_SHARD,
  codeAt,
} from '../projects/trading-terminal/public/shared/tapehouse_books.mjs';
import { judge } from '../projects/trading-terminal/public/shared/tapehouse_answers.mjs';
const style = `:root{color-scheme:dark;font:15px/1.55 system-ui,sans-serif;background:#0c1014;color:#eef3ed}*{box-sizing:border-box}body{max-width:1050px;padding:clamp(12px,3vw,35px);margin:auto}header,main,article{background:#151b20;border:1px solid #303a3d;border-radius:8px;padding:clamp(12px,2vw,24px);margin-bottom:14px}a{color:#c3f778}small{font:11px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.09em;color:#b2d99b}h1,h2,h3,p{margin:4px 0 10px}h1,h2{letter-spacing:-.045em}h1{font-size:clamp(26px,4vw,42px)}nav,form,.row,.links{display:flex;align-items:center;flex-wrap:wrap;gap:8px}input,select,button{font:inherit;color:inherit;background:#20292e;border:1px solid #47524f;border-radius:5px;padding:6px 10px}button{cursor:pointer}.primary{color:#162510;background:#c3f778}#number{width:80px}#amount{width:160px}button:disabled{opacity:.5}button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #c3f778}ul,ol{padding-left:22px}.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font:13px/1.6 ui-monospace,monospace}td,th{padding:4px 8px;text-align:left;white-space:nowrap;border-bottom:1px solid #2a333b}label{display:inline-flex;align-items:center;gap:5px}#options{width:100%;display:flex;flex-wrap:wrap;gap:6px}#options label{border:1px solid #404d48;border-radius:4px;padding:6px}#result{background:#1c2922;border-left:3px solid #bce88c;padding:14px;margin-top:12px}[hidden]{display:none!important}footer,p{color:#acb8b4}.links a{display:block;min-width:200px;padding:12px;border:1px solid #3c4c3e;border-radius:5px;text-decoration:none}.links a span{display:block;color:#aab8af}.error{color:#fbc09c}`;
function reader(prefix, total, span, score) {
  const $ = (id) => document.getElementById(id);
  let current = null,
    latest = 0,
    cached = -1,
    rows = null;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  async function open(n) {
    const run = ++latest;
    $('error').textContent = '';
    if (!Number.isInteger(n) || n < 1 || n > total) {
      $('error').textContent = 'Enter a case from 1 to ' + total + '.';
      return;
    }
    const chapter = Math.floor((n - 1) / span);
    try {
      let pool = rows;
      if (cached !== chapter) {
        if (!globalThis.DecompressionStream)
          throw Error(
            'Use a modern browser or start the local Tapehouse server to read this edition.',
          );
        const bytes = Uint8Array.from(atob($('p' + chapter).textContent), (v) =>
          v.charCodeAt(0),
        );
        pool = JSON.parse(
          await new Response(
            new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
          ).text(),
        );
      }
      if (latest !== run) return;
      cached = chapter;
      rows = pool;
      const c = pool[(n - 1) % span];
      if (c.id !== prefix + '-' + String(n).padStart(4, '0'))
        throw Error('Damaged chapter. Extract the original archive again.');
      current = c;
      $('number').value = n;
      $('prev').disabled = n === 1;
      $('next').disabled = n === total;
      $('code').textContent = c.id;
      $('headline').textContent = c.headline;
      $('ask').textContent = c.ask;
      $('facts').replaceChildren(...c.facts.map(([k, v]) => node('li', k + ': ' + v)));
      const table = document.createElement('table'),
        head = table.createTHead().insertRow();
      for (const h of c.data.headers) head.append(node('th', h));
      const body = table.createTBody();
      for (const row of c.data.rows) {
        const tr = body.insertRow();
        for (const v of row) tr.append(node('td', v));
      }
      $('evidence').replaceChildren(table);
      $('options').replaceChildren();
      for (const o of c.choices) {
        const label = node('label', ''),
          input = document.createElement('input');
        input.type = 'radio';
        input.name = 'choice';
        input.value = o.value;
        label.append(input, document.createTextNode(o.label));
        $('options').append(label);
      }
      $('amount-label').hidden = !!c.choices.length;
      $('amount').value = '';
      $('hint').textContent = c.hint;
      $('result').hidden = true;
      $('card').hidden = false;
    } catch (e) {
      if (latest === run) {
        $('card').hidden = true;
        current = null;
        $('error').textContent = e.message;
      }
    }
  }
  function finish(answer) {
    if (!current) return;
    try {
      const correct = score(current, current.key, answer);
      $('verdict').textContent =
        correct === null
          ? 'Worked example'
          : correct
            ? 'Correct decision'
            : 'Review the evidence';
      $('outcome').textContent = current.key.label;
      $('steps').replaceChildren(...current.key.steps.map((s) => node('li', s)));
      $('result').hidden = false;
      $('error').textContent = '';
    } catch (e) {
      $('error').textContent = e.message;
    }
  }
  $('jump').onsubmit = (e) => {
    e.preventDefault();
    open(Number($('number').value));
  };
  $('prev').onclick = () => current && open(Number(current.id.slice(2)) - 1);
  $('next').onclick = () => current && open(Number(current.id.slice(2)) + 1);
  $('draw').onclick = () =>
    open(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % total));
  $('decision').onsubmit = (e) => {
    e.preventDefault();
    if (current)
      finish(
        current.choices.length
          ? (document.querySelector('[name=choice]:checked')?.value ?? '')
          : $('amount').value,
      );
  };
  $('reveal').onclick = () => finish(null);
  open(1);
}
function page(title, body, script = '') {
  const hash = script
    ? "'sha256-" + createHash('sha256').update(script).digest('base64') + "'"
    : "'none'";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hash}; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${title} · Tapehouse</title><style>${style}</style></head><body>${body}${script ? '<script>' + script + '</script>' : ''}</body></html>`;
}
export async function offlineBooks(out) {
  const store = new FieldbookStore(),
    files = [],
    links = [];
  for (const b of BOOKS) {
    const shards = [];
    let chapter = [];
    for (let n = 1; n <= PER_BOOK; n++) {
      const c = await store.get(codeAt(b, n)),
        q = question(c),
        s = solution(c);
      chapter.push({
        id: c.id,
        headline: q.headline,
        ask: q.ask,
        choices: q.choices,
        facts: q.facts,
        data: q.data,
        hint: q.hint,
        key: { answer: s.answer, label: s.label, steps: s.steps },
      });
      if (n % PER_SHARD === 0) {
        shards.push(gzipSync(JSON.stringify(chapter), { level: 7 }).toString('base64'));
        chapter = [];
      }
    }
    const rel = `projects/${b.slug}/${b.stem}_fieldbook.html`;
    files.push(rel);
    links.push(`<a href="${rel}">${b.title}<span>${b.topic} · 6,240 cases</span></a>`);
    const script = `(${reader.toString()})(${JSON.stringify(b.prefix)},${PER_BOOK},${PER_SHARD},${judge.toString()});`;
    const body = `<header><small>TAPEHOUSE / OFFLINE PRACTICE</small><h1>${b.title}</h1><p>${b.description}</p><a href="../../Open-Fieldbooks.html">Four-book index</a></header><main><form id="jump"><label>Case 1–6,240 <input id="number" type="number" min="1" max="6240" value="1"></label><button class="primary">Open</button><button type="button" id="prev" aria-label="Previous case">←</button><button type="button" id="next" aria-label="Next case">→</button><button id="draw" type="button">Draw one</button></form><p id="error" class="error" role="status"></p><noscript>Enable JavaScript for this local exercise. Nothing is sent outside this file.</noscript></main><article id="card" hidden><small id="code"></small><h2 id="headline"></h2><ul id="facts"></ul><div class="scroll" id="evidence"></div><h3 id="ask"></h3><form id="decision"><div id="options"></div><label id="amount-label">Realised INR <input id="amount"></label><button class="primary" id="check">Check answer</button><button type="button" id="reveal">Reveal working</button></form><details><summary>Reasoning hint</summary><p id="hint"></p></details><section id="result" hidden><small id="verdict"></small><h3 id="outcome"></h3><ol id="steps"></ol></section></article><footer>Fully local synthetic cases. No account access, network, order submission or progress tracking.</footer>${shards.map((data, i) => `<script type="application/octet-stream" id="p${i}">${data}</script>`).join('')}`;
    await writeFile(join(out, rel), page(b.title, body, script), { flag: 'wx' });
  }
  const index = 'Open-Fieldbooks.html';
  await writeFile(
    join(out, index),
    page(
      'Decision fieldbooks',
      `<header><small>TAPEHOUSE / PORTABLE EDITION</small><h1>Decision fieldbooks</h1><p>24,960 checked synthetic cases in four separate projects. Select a book, inspect the supplied evidence, make a decision and compare the worked answer. No installation, login or network required in a modern browser.</p></header><main class="links">${links.join('')}</main><footer>For the full paper exchange with persistent demo accounts, follow START-HERE.txt. These local books never touch a desk.</footer>`,
    ),
    { flag: 'wx' },
  );
  return [index, ...files];
}
