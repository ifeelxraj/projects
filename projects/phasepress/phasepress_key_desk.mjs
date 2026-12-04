import { channels, tracksFor, changeKey } from './phasepress_keys.mjs';
import { BOUNDS } from './phasepress_motion.mjs';
export function keyDesk(d) {
  d.$('tracks').insertAdjacentHTML(
    'afterend',
    `<details class="key-editor"><summary>Edit a keyframe</summary><p class="tip">Shape one interior pose. The start and final registration stay intact.</p><div class="key-pickers"><label>Material<select id="key-layer"></select></label><label>At offset<select id="key-at"></select></label></div><div class="key-values" id="key-values"></div><div class="row"><button type="button" id="save-pose">Apply pose</button><button type="button" id="reset-pose">Restore original</button></div></details>`,
  );
  d.options(
    d.$('key-layer'),
    ['Ground', 'Body', 'Trace'].map((s, i) => [i, s]),
  );
  channels.forEach((text, i) => {
    const label = d.el('label', text),
      v = d.el('input');
    v.type = 'number';
    v.min = BOUNDS[i + 1][0];
    v.max = BOUNDS[i + 1][1];
    v.step = '1';
    v.id = 'pose-' + i;
    label.append(v);
    d.$('key-values').append(label);
  });
  let prior = '';
  function read() {
    const l = +d.$('key-layer').value,
      t = tracksFor(d.scene())[l],
      k = +d.$('key-at').value || 1;
    channels.forEach((_, i) => (d.$('pose-' + i).value = t[k][i + 1]));
    d.$('reset-pose').disabled = !d.scene().edits.some((r) => r[0] === l && r[1] === k);
  }
  function select() {
    const s = d.scene(),
      l = +d.$('key-layer').value,
      t = tracksFor(s)[l],
      k = prior === s.score ? +d.$('key-at').value : 1;
    d.options(
      d.$('key-at'),
      t.slice(1, -1).map((f, j) => [j + 1, f[0] + '%']),
    );
    d.$('key-at').value = String(Math.max(1, Math.min(k, t.length - 2)));
    prior = s.score;
    read();
  }
  d.listen('key-layer', 'change', select);
  d.listen('key-at', 'change', () => {
    read();
    d.seek(tracksFor(d.scene())[+d.$('key-layer').value][+d.$('key-at').value][0] / 100);
  });
  for (const [id, clear] of [
    ['save-pose', false],
    ['reset-pose', true],
  ])
    d.listen(id, 'click', () => {
      const l = +d.$('key-layer').value,
        k = +d.$('key-at').value;
      const values = clear ? null : channels.map((_, i) => d.$('pose-' + i).valueAsNumber);
      d.patch({ edits: changeKey(d.scene(), l, k, values) });
      d.seek(tracksFor(d.scene())[l][k][0] / 100);
      d.note(clear ? 'Original pose restored.' : 'Pose applied to this section.');
    });
  d.onDraw(select);
}
