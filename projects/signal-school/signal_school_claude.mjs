import { target } from './signal_school_engine.mjs';
import { selection } from './signal_school_receipt.mjs';
export function prompt(st, goal) {
  if (typeof goal !== 'string' || !goal.trim() || goal.length > 480)
    throw Error('Give a direction in 1–480 characters.');
  const { c, m, row } = st;
  return `Audit a fictional field-study brief. Only reason about the supplied evidence; no tools, web searches or code execution. Do not infer real-world certification.\n\nDirection: ${goal.trim()}\nCase: ${row.id} · ${m.name}\nScope: ${c.scope}\nBrief: ${m.brief}\n\n${c.rules.map((r, i) => `${r.id} | ${r.label}: ${target(r, m.limits[i])}; calculation ${r.op}; ${r.fields.map((f, j) => f + '=' + row.x[i][j]).join(', ')}`).join('\n')}\n\nRules: net subtracts the second reading; pct and permille use numerator/denominator × 100 or 1000; contrast is 100 × (light+50)/(dark+50) on the supplied 0–1000 luminances. Overlap is the nonnegative intersection of the two intervals. Compare before rounding.\nReturn exactly one JSON object with keys id (the exact case ID) and holds (array of unique failed rule IDs, or []). No prose.`;
}
export function reply(st, raw) {
  if (typeof raw !== 'string' || raw.length > 4096)
    throw Error('Reply must be under 4 KiB.');
  const s = raw.trim(),
    match = /^```(?:json)?\s*\n([\s\S]+)\n```$/i.exec(s);
  let v;
  try {
    v = JSON.parse(match ? match[1] : s);
  } catch {
    throw Error('Use one JSON object, optionally in a JSON code fence.');
  }
  if (!v || Object.keys(v).sort().join(',') !== 'holds,id' || v.id !== st.row.id)
    throw Error('Reply must identify this case and only its holds.');
  return selection(st.c, v.holds);
}
export function claudeDesk(d) {
  const s = d.module(
    'claude-room',
    'Claude brief',
    'Draft an evidence-only prompt locally. Share it yourself if you choose; no API connection or key. Validate a JSON reply before applying its marks.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<button class="tool-open" id="claude-open">Open prompt desk ↗</button>',
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="claude-dialog" aria-labelledby="claude-title"><div class="line-head"><h2 id="claude-title">Prompt desk</h2><button id="claude-close">Close</button></div><label class="dialog-field">Your direction<textarea id="claude-goal" maxlength="480" rows="2">Identify the holds and compare measurements before rounding.</textarea></label><button id="claude-build">Build prompt</button><label class="dialog-field">Editable prompt<textarea id="claude-text" rows="5" maxlength="20000"></textarea></label><button id="claude-copy">Copy prompt</button><label class="dialog-field">Paste JSON reply<textarea id="claude-reply" rows="3" maxlength="4096"></textarea></label><div class="actions"><button id="claude-check">Validate</button><button class="primary" id="claude-use" disabled>Use these marks</button></div><p id="claude-status" role="status"></p></dialog>`,
  );
  let approved = null,
    id = null;
  function reset() {
    approved = null;
    d.$('claude-use').disabled = true;
    d.$('claude-status').textContent = '';
  }
  function build() {
    reset();
    try {
      d.$('claude-text').value = prompt(d.get(), d.$('claude-goal').value);
    } catch (e) {
      d.$('claude-text').value = '';
      d.$('claude-status').textContent = e.message;
    }
  }
  d.onCase(() => {
    reset();
    id = null;
  });
  d.listen('claude-open', 'click', () => {
    if (id !== d.get().row.id) {
      id = d.get().row.id;
      build();
      d.$('claude-reply').value = '';
    }
    d.$('claude-dialog').showModal();
  });
  d.listen('claude-build', 'click', build);
  d.listen('claude-goal', 'input', () => {
    reset();
    d.$('claude-text').value = '';
  });
  d.listen('claude-close', 'click', () => d.$('claude-dialog').close());
  d.listen('claude-copy', 'click', async () => {
    const f = d.$('claude-text');
    if (!f.value.trim()) return;
    try {
      await navigator.clipboard.writeText(f.value);
      d.$('claude-status').textContent = 'Copied. No text was sent to a model.';
    } catch {
      f.focus();
      f.select();
      d.$('claude-status').textContent = 'Prompt selected. Use Copy on your device.';
    }
  });
  d.listen('claude-reply', 'input', reset);
  d.listen('claude-check', 'click', () => {
    reset();
    try {
      approved = reply(d.get(), d.$('claude-reply').value);
      d.$('claude-use').disabled = false;
      d.$('claude-status').textContent =
        `Valid structure · ${approved.length} hold(s). Check the review to test accuracy.`;
    } catch (e) {
      d.$('claude-status').textContent = e.message;
    }
  });
  d.listen('claude-use', 'click', () => {
    if (!approved) return;
    d.setMarks(approved);
    d.$('claude-dialog').close();
    d.note('Marks applied. Check your review to measure the result.');
  });
}
