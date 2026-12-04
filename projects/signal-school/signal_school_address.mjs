import { address } from './signal_school_engine.mjs';
export function route(hash) {
  if (!hash.startsWith('#case=')) return null;
  return address(hash.slice(6));
}
export function bookmark(url, id) {
  address(id);
  const u = new URL(url);
  if (!['https:', 'http:'].includes(u.protocol)) return id;
  u.search = u.username = u.password = '';
  u.hash = 'case=' + id;
  return u.href;
}
export function addressDesk(d) {
  const initial = location.hash;
  d.$('case-no').insertAdjacentHTML(
    'afterend',
    '<button id="case-link" class="head-link" type="button">Copy case address</button>',
  );
  const open = async (h) => {
    try {
      const tuple = route(h);
      if (tuple) await d.open(...tuple);
    } catch (e) {
      d.note(e.message);
    }
  };
  d.onCase(({ row }) => {
    if (location.protocol === 'file:') return;
    try {
      history.replaceState(null, '', '#case=' + row.id);
    } catch {
      /* Sandboxed readers can still copy the ID. */
    }
  });
  if (initial.startsWith('#case=')) void open(initial);
  window.addEventListener('hashchange', () => open(location.hash));
  d.listen('case-link', 'click', async () => {
    const id = d.get().row.id,
      u = bookmark(location.href, id);
    try {
      await navigator.clipboard.writeText(u);
      d.note(
        u === id ? 'Case ID copied.' : 'Bookmark copied; it contains no answers or notes.',
      );
    } catch {
      d.note('Public case ID: ' + id);
    }
  });
}
