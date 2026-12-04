import { papers } from './phasepress_project.mjs';
const lum = (hex) => {
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
export function contrast(p) {
  const [, paper, ink] = papers[p];
  const a = lum(paper),
    b = lum(ink);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export function paperDesk(d) {
  d.$('fields').insertAdjacentHTML(
    'afterbegin',
    '<section class="bank"><h3>Paper &amp; ink</h3><div class="papers" id="papers" role="group" aria-label="Print palette"></div><p class="swatch-read" id="paper-read"></p></section>',
  );
  for (const [id, [name, paper, ink]] of Object.entries(papers)) {
    const b = d.el('button');
    b.type = 'button';
    b.style.setProperty('--tone', paper);
    b.style.setProperty('--mark', ink);
    b.title = name;
    b.setAttribute('aria-label', name);
    b.onclick = () => d.patch({ paper: id });
    d.$('papers').append(b);
    d.onDraw(() => {
      b.setAttribute('aria-pressed', String(d.scene().paper === id));
    });
  }
  d.onDraw(() => {
    const k = d.scene().paper;
    d.$('paper-read').textContent =
      `${papers[k][0]} · ${contrast(k).toFixed(1)}:1 ink contrast`;
  });
}
