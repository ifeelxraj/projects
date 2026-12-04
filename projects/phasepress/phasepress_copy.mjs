import { score } from './phasepress_library.mjs';
import { sceneFrom } from './phasepress_project.mjs';
export function audition(old, next) {
  if (old.score === next.id) return old; // Reselecting is not a destructive reset.
  const previous = sceneFrom(score(old.score)),
    defaults = sceneFrom(next);
  for (const key of [
    'title',
    'body',
    'eyebrow',
    'paper',
    'layout',
    'trigger',
    'power',
    'ms',
  ])
    if (old[key] !== previous[key]) defaults[key] = old[key];
  return defaults;
}
export function copyDesk(d) {
  d.$('fields').insertAdjacentHTML(
    'beforeend',
    `<section class="bank"><h3>Typesetting</h3><label for="eyebrow">Overline</label><input id="eyebrow" maxlength="48"><label for="title-text">Headline</label><input id="title-text" maxlength="88"><label for="body-text">Caption</label><textarea id="body-text" rows="2" maxlength="240"></textarea></section>`,
  );
  for (const [id, k] of [
    ['eyebrow', 'eyebrow'],
    ['title-text', 'title'],
    ['body-text', 'body'],
  ]) {
    d.listen(id, 'change', () => {
      try {
        d.patch({ [k]: d.$(id).value });
      } catch (err) {
        d.$(id).value = d.scene()[k];
        throw err;
      }
    });
    d.onDraw(() => (d.$(id).value = d.scene()[k]));
  }
}
