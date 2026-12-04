import { plot } from './tapehouse_plot.mjs';
import { esc, money, num } from './tapehouse_shell.mjs';
export function casePlot(parent, chart, caption) {
  if (!chart) return;
  const section = document.createElement('section');
  section.className = 'case-plot';
  section.innerHTML = `<div class="legend">${chart.names.map((n) => `<span>${esc(n)}</span>`).join('')}</div><div tabindex="0" class="plot" role="group" aria-label="${esc(caption)}; use arrow keys to inspect"></div><div class="plot-reading"></div>`;
  parent.append(section);
  plot(section.querySelector('.plot'), {
    series: chart.names.map((name, j) => ({ name, values: chart.lines[j] })),
    labels: chart.x,
    format: (v) => (chart.unit === 'INR' ? money(Math.round(v)) : num(Math.round(v))),
    description: caption,
    readout: section.querySelector('.plot-reading'),
  });
}
