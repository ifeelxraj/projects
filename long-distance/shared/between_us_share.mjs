export async function copyText(text) {
  try {
    const clipboard = navigator.clipboard;
    if (typeof clipboard?.writeText !== 'function') return false;
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
export function revealCopy(field, text) {
  field.hidden = false;
  field.value = text;
  field.focus();
  field.select();
}
export function fragmentLink(base, key, value) {
  const url = new URL(base);
  url.search = '';
  url.hash = new URLSearchParams({ [key]: value }).toString();
  return url.href;
}
export function fragmentValue(hash, key) {
  return new URLSearchParams(hash.replace(/^#/, '')).get(key);
}
