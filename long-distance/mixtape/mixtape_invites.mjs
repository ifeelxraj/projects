import { fragmentLink, fragmentValue } from '../shared/between_us_share.mjs';

export function inviteFrom(hash) {
  const m = /^([A-Za-z0-9_-]{12})\.([A-Za-z0-9_-]{32})$/.exec(
    fragmentValue(hash, 'room') || '',
  );
  if (!m) return null;
  return { id: m[1], key: m[2] };
}
// `/mixtape`, `/mixtape/` and `/mixtape/index.html` are the same listening space.
const directory = (path) => path.replace(/\/(?:index\.html)?$/, '') + '/';
export function inviteUrl(base, { id, key }) {
  const url = new URL(base);
  url.pathname = directory(url.pathname);
  url.username = url.password = '';
  return fragmentLink(url, 'room', id + '.' + key);
}
export function pastedInvite(text, base) {
  let u;
  try {
    u = new URL(text);
  } catch {
    throw new Error('Paste the complete Between Us invitation.');
  }
  const here = new URL(base),
    invite = inviteFrom(u.hash);
  if (!invite)
    throw new Error(
      'The link is missing its room invitation. Use Copy invitation inside the listening room.',
    );
  if (
    u.username ||
    u.password ||
    u.origin !== here.origin ||
    directory(u.pathname) !== directory(here.pathname)
  )
    throw new Error('Open the invitation on the Between Us site that created it.');
  return invite;
}
