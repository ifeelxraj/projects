import { fmtTime } from './phasepress_motion.mjs';
export function adjacent(tracks, progress, step) {
  const offsets = [...new Set(tracks.flat().map((f) => f[0] / 100))].sort((a, b) => a - b);
  return step > 0
    ? (offsets.find((v) => v > progress + 0.00001) ?? 1)
    : (offsets.reverse().find((v) => v < progress - 0.00001) ?? 0);
}
export function transportDesk(d) {
  d.$('fields').insertAdjacentHTML(
    'beforeend',
    `<section class="bank"><h3>Motion settings</h3><label for="duration">Duration <output id="ms-value"></output></label><input id="duration" type="range" min="800" max="8000" step="50"><label for="power">Strength <output id="power-value"></output></label><input id="power" type="range" min="0" max="110" step="1"></section>`,
  );
  d.$('tracks').insertAdjacentHTML(
    'afterend',
    '<div class="track-actions"><button id="earlier" type="button">← Previous key</button><button id="later" type="button">Next key →</button></div>',
  );
  for (const [id, k, out, format] of [
    ['duration', 'ms', 'ms-value', fmtTime],
    ['power', 'power', 'power-value', (p) => p + '%'],
  ]) {
    d.listen(id, 'input', () => (d.$(out).textContent = format(+d.$(id).value)));
    d.listen(id, 'change', () => d.patch({ [k]: +d.$(id).value }));
    d.onDraw(() => {
      d.$(id).value = d.scene()[k];
      d.$(out).textContent = format(d.scene()[k]);
    });
  }
  for (const [id, step] of [
    ['earlier', -1],
    ['later', 1],
  ])
    d.listen(id, 'click', () => d.seek(adjacent(d.chosen().tracks, d.position(), step)));
}
