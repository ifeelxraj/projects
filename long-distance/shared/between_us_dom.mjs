// Insert personal text as text nodes, never as markup.
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function')
      node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  node.append(...children.filter((v) => v !== undefined && v !== null));
  return node;
}
export function notice(node, text, isError = false) {
  node.textContent = text;
  node.dataset.kind = isError ? 'error' : 'ok';
  if (node.id === 'status' && text) {
    const dismiss = el(
      'button',
      {
        type: 'button',
        class: 'notice-dismiss',
        'aria-label': 'Dismiss message',
        onclick: () => node.replaceChildren(),
      },
      '×',
    );
    node.append(dismiss);
  }
}
export function bounded(value, max, label = 'Text') {
  if (typeof value !== 'string' || value.trim().length > max)
    throw new Error(`${label} must fit in ${max} characters.`);
  return value.trim();
}
