import { project, sceneFrom } from './phasepress_project.mjs';
import { scores } from './phasepress_library.mjs';
export function arrange(input, index, action) {
  const doc = project(input),
    scenes = doc.scenes;
  if (!Number.isInteger(index) || !scenes[index]) throw Error('Select a section.');
  let target = index;
  if (action === 'add' || action === 'copy') {
    if (scenes.length === 8) throw Error('A site has up to eight sections.');
    target = index + 1;
    scenes.splice(
      target,
      0,
      action === 'copy'
        ? { ...scenes[index] }
        : sceneFrom(
            scores[
              (scores.findIndex((s) => s.id === scenes[index].score) + 24) % scores.length
            ],
          ),
    );
  } else if (action === 'remove') {
    if (scenes.length < 2) throw Error('Keep at least one section.');
    scenes.splice(index, 1);
    target = Math.min(index, scenes.length - 1);
  } else if (action === 'up' || action === 'down') {
    target = index + (action === 'up' ? -1 : 1);
    if (!scenes[target]) throw Error('That section is already at the edge.');
    [scenes[index], scenes[target]] = [scenes[target], scenes[index]];
  } else throw Error('Unknown edit.');
  return [project(doc), target];
}
export function sequenceDesk(d) {
  d.$('below').insertAdjacentHTML(
    'afterbegin',
    `<section class="module assembly"><div class="section-head"><div><span class="overline">03 / SEQUENCE</span><h2>Site assembly</h2></div><button id="new-section" type="button">+ Add section</button></div><label for="site-name">Site title</label><input id="site-name" maxlength="60"><div id="filmstrip" class="filmstrip" role="group" aria-label="Choose a site section"></div><div class="row trim"><button id="up" type="button">Move earlier</button><button id="down" type="button">Move later</button><button id="copy-scene" type="button">Duplicate</button><button id="remove" type="button">Remove</button></div></section>`,
  );
  d.listen('site-name', 'change', () => {
    try {
      d.set({ ...d.get(), name: d.$('site-name').value });
    } catch (e) {
      d.$('site-name').value = d.get().name;
      throw e;
    }
  });
  for (const [id, act] of [
    ['up', 'up'],
    ['down', 'down'],
    ['new-section', 'add'],
    ['copy-scene', 'copy'],
    ['remove', 'remove'],
  ])
    d.listen(id, 'click', () => d.set(...arrange(d.get(), d.index(), act)));
  d.onDraw(() => {
    const doc = d.get(),
      n = doc.scenes.length;
    d.$('site-name').value = doc.name;
    const keyboard = d.$('filmstrip').contains(document.activeElement);
    d.$('filmstrip').replaceChildren(
      ...doc.scenes.map((s, i) => {
        const b = d.el('button', `${String(i + 1).padStart(2, '0')} · ${s.title}`);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(i === d.index()));
        b.onclick = () => d.set(doc, i);
        return b;
      }),
    );
    if (keyboard) d.$('filmstrip').children[d.index()]?.focus({ preventScroll: true });
    for (const [id, disabled] of [
      ['up', d.index() === 0],
      ['down', d.index() === n - 1],
      ['new-section', n === 8],
      ['copy-scene', n === 8],
      ['remove', n === 1],
    ])
      d.$(id).disabled = disabled;
  });
}
