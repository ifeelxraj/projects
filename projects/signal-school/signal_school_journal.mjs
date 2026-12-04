import { address } from './signal_school_engine.mjs';
const slot = 'signal-school:practice:v1';
export function ledger(storage = () => window.localStorage) {
  function read() {
    let raw;
    try {
      raw = storage().getItem(slot);
    } catch {
      throw Error('Device storage unavailable. Use a downloaded receipt.');
    }
    if (raw === null) return [];
    try {
      if (raw.length > 65536) throw Error();
      const a = JSON.parse(raw);
      if (
        !Array.isArray(a) ||
        a.length > 160 ||
        new Set(a.map((s) => s.id)).size !== a.length ||
        !a.every(
          (s) =>
            address(s.id) &&
            Object.keys(s).sort().join(',') === 'extra,id,missed' &&
            [s.missed, s.extra].every((n) => Number.isInteger(n) && n >= 0 && n <= 7) &&
            s.missed + s.extra <= 7,
        )
      )
        throw Error();
      return a;
    } catch {
      throw Error(
        'Unreadable journal; not overwritten. Clear it explicitly to start again.',
      );
    }
  }
  return {
    read,
    save(review) {
      address(review.id);
      const a = read().filter((x) => x.id !== review.id);
      a.unshift({
        id: review.id,
        missed: review.missed.length,
        extra: review.extra.length,
      });
      try {
        storage().setItem(slot, JSON.stringify(a.slice(0, 160)));
      } catch {
        throw Error('Device did not save the journal. Download a receipt instead.');
      }
    },
    clear() {
      try {
        storage().removeItem(slot);
      } catch {
        throw Error('Device did not allow clearing the journal.');
      }
    },
  };
}
export function journalDesk(d) {
  const s = d.module(
    'journal-room',
    'Device journal',
    'Save a checked result only when you choose. This device keeps up to 160 case IDs and error counts, not identity or answers.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<div class="actions"><button id="journal-save" disabled>Save checked result</button><button id="journal-clear">Clear journal</button></div><p id="journal-status" role="status"></p><div id="journal-entries"></div>',
  );
  const book = ledger();
  let latest = null;
  function show() {
    const list = d.$('journal-entries');
    list.replaceChildren();
    try {
      const rows = book.read();
      d.$('journal-status').textContent =
        `${rows.length} saved · ${rows.filter((r) => !r.missed && !r.extra).length} exact. Latest six below.`;
      for (const r of rows.slice(0, 6)) {
        const b = d.el('button', `${r.id} · ${r.missed + r.extra ? 'revisit' : 'exact'}`);
        b.onclick = () => d.open(...address(r.id)).catch((e) => d.note(e.message));
        list.append(b);
      }
      d.$('journal-save').disabled = !latest;
      d.$('journal-clear').disabled = !rows.length;
    } catch (e) {
      d.$('journal-save').disabled = true;
      d.$('journal-clear').disabled = false;
      d.$('journal-status').textContent = e.message;
    }
  }
  d.listen('journal-save', 'click', () => {
    if (!latest || !d.graded()) {
      d.note('Check the current marks first.');
      return;
    }
    try {
      book.save(latest);
      show();
    } catch (e) {
      d.$('journal-status').textContent = e.message;
    }
  });
  d.listen('journal-clear', 'click', () => {
    if (confirm('Remove this browser’s saved review summaries?')) {
      book.clear();
      show();
    }
  });
  d.onCase(() => {
    latest = null;
    show();
  });
  d.onGrade((r) => {
    latest = r;
    show();
  });
  window.addEventListener('storage', (e) => {
    if (e.key === slot || e.key === null) show();
  });
}
