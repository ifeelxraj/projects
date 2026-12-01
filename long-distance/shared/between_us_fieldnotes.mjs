import { copyText, fragmentLink, revealCopy } from './between_us_share.mjs';
export function fieldLink(base, slug, key, code) {
  if (
    !/^[a-z][a-z-]*$/.test(slug) ||
    !/^[a-z]+$/.test(key) ||
    typeof code !== 'string' ||
    !code.length ||
    code.length > 160
  )
    throw Error('Invalid postcard.');
  const u = new URL(base);
  if (!['http:', 'https:'].includes(u.protocol))
    throw Error('Open this space on the running Between Us site first.');
  u.username = u.password = '';
  u.pathname = '/' + slug + '/';
  return fragmentLink(u, key, code);
}
export function fieldCode(hash, key) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (!p.has(key)) return null;
  if (hash.length > 300 || [...p].length !== 1 || !p.get(key) || p.get(key).length > 160)
    throw Error('This postcard is incomplete. Ask for a new link.');
  return p.get(key);
}
// Invalidate a stale clipboard fallback whenever the selection or seat changes.
export function copyCard(button, field, link, report) {
  let generation = 0;
  const clear = () => {
    generation++;
    field.value = '';
    field.hidden = true;
  };
  button.onclick = async () => {
    clear();
    const active = generation;
    try {
      const url = link();
      const ok = await copyText(url);
      if (active !== generation) return;
      if (ok) report('Link copied. Send it privately to your person.');
      else {
        revealCopy(field, url);
        report('Select and copy the link below the button.');
      }
    } catch (e) {
      if (active === generation) report(e.message, true);
    }
  };
  return clear;
}
