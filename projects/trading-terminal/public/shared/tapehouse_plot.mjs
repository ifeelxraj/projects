import { esc, redrawOnResize } from './tapehouse_shell.mjs';
// Equally spaced observed samples. No smoothing or extrapolating a future price.
export function plot(node, { series, labels, format, description, readout }) {
  redrawOnResize(node, () => plot(node, { series, labels, format, description, readout }));
  const W = Math.max(260, node.clientWidth),
    H = Math.max(150, node.clientHeight),
    x0 = 12,
    x1 = W - 105,
    y0 = 12,
    y1 = H - 30,
    n = labels.length,
    values = series.flatMap((s) => s.values);
  if (!n || !values.length) {
    node.textContent = 'No observations.';
    return;
  }
  let low = Math.min(...values),
    high = Math.max(...values),
    pad = Math.max(1, (high - low) * 0.12);
  low -= pad;
  high += pad;
  const x = (i) => x0 + (i * (x1 - x0)) / Math.max(1, n - 1),
    y = (v) => y1 - ((v - low) / (high - low)) * (y1 - y0);
  let g = '';
  for (let j = 0; j < 5; j++) {
    const cy = y0 + (j * (y1 - y0)) / 4;
    g += `<path d="M${x0} ${cy}H${x1}" stroke="#29313a"/><text x="${x1 + 8}" y="${cy + 4}">${esc(format(high - ((high - low) * j) / 4))}</text>`;
  }
  for (let j = 0; j < Math.min(5, n); j++) {
    const i = Math.round(((n - 1) * j) / Math.max(1, Math.min(5, n) - 1));
    g += `<text x="${x(i)}" y="${H - 7}" text-anchor="${j === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(labels[i])}</text>`;
  }
  const colors = ['#bdf17c', '#8dbaff', '#e3b373'];
  series.forEach((s, j) => {
    const d = s.values.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join(' ');
    if (!j && n > 1) g += `<path d="${d} L${x(n - 1)} ${y1}H${x0}Z" fill="#bdf17c0b"/>`;
    g += `<path d="${d}" fill="none" stroke="${colors[j]}" stroke-width="${j === 2 ? 1 : 2}" ${j === 2 ? 'stroke-dasharray="5 5"' : ''} vector-effect="non-scaling-stroke"/><circle cx="${x(n - 1)}" cy="${y(s.values.at(-1))}" r="3" fill="${colors[j]}"/>`;
  });
  g += `<line class="plot-cross" y1="${y0}" y2="${y1}" stroke="#a9b8ac" stroke-dasharray="3 3" visibility="hidden"/>`;
  node.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(description)}">${g}</svg>`;
  let cursor = n - 1;
  function show(i, active) {
    cursor = Math.max(0, Math.min(i, n - 1));
    readout.textContent =
      labels[cursor] +
      ' · ' +
      series.map((s) => s.name + ' ' + format(s.values[cursor])).join('  /  ');
    const line = node.querySelector('.plot-cross');
    line.setAttribute('x1', x(cursor));
    line.setAttribute('x2', x(cursor));
    line.setAttribute('visibility', active ? 'visible' : 'hidden');
  }
  node.onpointermove = (e) => {
    const b = node.getBoundingClientRect();
    show(
      Math.round(((((e.clientX - b.left) / b.width) * W - x0) / (x1 - x0)) * (n - 1)),
      true,
    );
  };
  node.onpointerleave = () => show(n - 1, false);
  node.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      show(
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? n - 1
            : cursor + (e.key === 'ArrowLeft' ? -1 : 1),
        true,
      );
    }
  };
  show(n - 1, false);
}
