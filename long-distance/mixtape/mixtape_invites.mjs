import { fragmentLink, fragmentValue } from '../shared/between_us_share.mjs';

export function inviteFrom(hash) {
  const m = /^([A-Za-z0-9_-]{12})\.([A-Za-z0-9_-]{32})$/.exec(
    fragmentValue(hash, 'room') || '',
  );
  if (!m) return null;
  return { id: m[1], key: m[2] };
}
export const inviteUrl = (base, { id, key }) => fragmentLink(base, 'room', id + '.' + key);
export function pastedInvite(text, base) {
  let u;
  try {
    u = new URL(text);
  } catch {
    throw new Error('Paste the complete Between Us invitation.');
  }
  const here = new URL(base),
    invite = inviteFrom(u.hash);
  if (!invite || u.origin !== here.origin || u.pathname !== here.pathname)
    throw new Error('Use an invitation from this listening space.');
  return invite;
}
