import { address, evaluate, holds } from './signal_school_engine.mjs';
export function selection(c, marks) {
  if (
    !Array.isArray(marks) ||
    marks.length > 7 ||
    new Set(marks).size !== marks.length ||
    !marks.every((k) => c.rules.some((r) => r.id === k))
  )
    throw Error('Use unique gate IDs from this course.');
  return c.rules.map((r) => r.id).filter((k) => marks.includes(k));
}
export function receipt(st, marks, note = '') {
  if (typeof note !== 'string' || note.length > 600)
    throw Error('Limit the note to 600 characters.');
  return {
    format: 'signal-school/review-1',
    id: st.row.id,
    selected: selection(st.c, marks),
    evidence: st.row.x.map((v) => [...v]),
    note,
  };
}
export async function proof(raw, lookup) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > 8192)
    throw Error('Receipt must be under 8 KiB.');
  let v;
  try {
    v = JSON.parse(raw);
  } catch {
    throw Error('Paste one complete receipt JSON object.');
  }
  if (
    !v ||
    Object.keys(v).sort().join(',') !== 'evidence,format,id,note,selected' ||
    v.format !== 'signal-school/review-1'
  )
    throw Error('Unknown receipt shape.');
  const st = await lookup(...address(v.id)),
    r = receipt(st, v.selected, v.note);
  if (JSON.stringify(r.evidence) !== JSON.stringify(v.evidence))
    throw Error('Evidence differs from the published case.');
  const h = holds(evaluate(st.c, st.m, r.evidence));
  return {
    r,
    exact: h.length === r.selected.length && h.every((k) => r.selected.includes(k)),
  };
}
export function receiptDesk(d) {
  const s = d.module(
    'receipt-room',
    'Review receipt',
    'Export your marks with their underlying evidence. Imported receipts are compared against the local reference and rescored.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    `<label class="dialog-field">Optional note (local)<textarea id="receipt-note" maxlength="600" rows="2"></textarea></label><div class="actions"><button id="receipt-out">Download receipt JSON</button><button id="receipt-in">Read receipt</button></div>`,
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="receipt-dialog" aria-labelledby="receipt-title"><div class="line-head"><h2 id="receipt-title">Read a receipt</h2><button id="receipt-close">Close</button></div><label class="dialog-field">Paste receipt JSON<textarea rows="6" id="receipt-raw" maxlength="8192" spellcheck="false"></textarea></label><div class="actions"><button id="receipt-check">Check receipt</button><button class="primary" id="receipt-use" disabled>Open review</button></div><p id="receipt-status" role="status"></p></dialog>`,
  );
  let good = null,
    version = 0;
  function clear() {
    version++;
    good = null;
    d.$('receipt-use').disabled = true;
    d.$('receipt-status').textContent = '';
  }
  d.onCase(() => (d.$('receipt-note').value = ''));
  d.listen('receipt-out', 'click', () => {
    const r = receipt(d.get(), d.marked(), d.$('receipt-note').value);
    d.download(r.id + '.review.json', JSON.stringify(r, null, 2), 'application/json');
  });
  d.listen('receipt-in', 'click', () => {
    clear();
    d.$('receipt-raw').value = '';
    d.$('receipt-dialog').showModal();
  });
  d.listen('receipt-close', 'click', () => d.$('receipt-dialog').close());
  d.listen('receipt-dialog', 'close', clear);
  d.listen('receipt-raw', 'input', clear);
  d.listen('receipt-check', 'click', async () => {
    clear();
    const ticket = version;
    try {
      const obj = await proof(d.$('receipt-raw').value, d.lookup);
      if (ticket !== version) return;
      good = obj.r;
      d.$('receipt-use').disabled = false;
      d.$('receipt-status').textContent =
        `Verified ${good.id}. Marks ${obj.exact ? 'match' : 'differ from'} the reference.`;
    } catch (e) {
      if (ticket === version) d.$('receipt-status').textContent = e.message;
    }
  });
  d.listen('receipt-use', 'click', async () => {
    if (!good) return;
    const r = good;
    await d.open(...address(r.id));
    d.setMarks(r.selected);
    d.$('receipt-note').value = r.note;
    d.grade();
    d.$('receipt-dialog').close();
  });
}
