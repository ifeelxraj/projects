import { find, linked, link } from './phasepress_finder.mjs';
import { journal } from './phasepress_history.mjs';
import { tracksFor } from './phasepress_keys.mjs';
import { install } from './phasepress_tools.mjs';
import { audition } from './phasepress_copy.mjs';
import { scores, collections, score } from './phasepress_library.mjs';
import { forms, gestures } from './phasepress_catalog.mjs';
import { fresh, papers, project, sceneFrom } from './phasepress_project.mjs';
import { plate } from './phasepress_plates.mjs';
import { sheetCSS, sceneCSS, sceneHTML, site } from './phasepress_render.mjs';
import { fmtTime } from './phasepress_motion.mjs';
const $ = (id) => document.getElementById(id),
  el = (tag, txt) => Object.assign(document.createElement(tag), { textContent: txt ?? '' });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let doc = project(fresh()),
  active = 0,
  progress = 0,
  playing = false,
  start = 0,
  raf = 0,
  page = 0;
const scene = () => doc.scenes[active],
  chosen = () => score(scene().score),
  hooks = { draw: [], change: [] };
const history = journal();
let timer;
function note(msg) {
  clearTimeout(timer);
  $('notice').textContent = msg;
  timer = setTimeout(() => ($('notice').textContent = ''), 4400);
}
function download(name, data, type) {
  const u = URL.createObjectURL(new Blob([data], { type })),
    a = el('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2500);
}
function set(docNext, idx = active, record = true) {
  const safe = project(docNext);
  if (record) history.edit(doc, active, safe);
  stop();
  doc = safe;
  active = Math.max(0, Math.min(idx, doc.scenes.length - 1));
  progress = 0;
  draw();
  for (const f of hooks.change) f();
}
function patch(values) {
  const scenes = doc.scenes.map((s, i) => (i === active ? { ...s, ...values } : s));
  set({ ...doc, scenes });
}
function listen(id, event, fn) {
  $(id).addEventListener(event, (e) => {
    try {
      fn(e);
    } catch (err) {
      note(err.message);
    }
  });
}
const css = el('style'),
  sheet = el('style');
css.textContent = sheetCSS;
document.head.append(css, sheet);
const size = 6;
function options(select, rows) {
  select.replaceChildren(
    ...rows.map(([v, t]) => {
      const o = el('option', t);
      o.value = v;
      return o;
    }),
  );
}
options($('collection'), [
  ['', 'All collections'],
  ...collections.map((k) => [k, forms[k].name]),
]);
function visible() {
  return find($('collection').value, $('find-score').value);
}
function library() {
  const focused = document.activeElement?.dataset.score;
  const all = visible(),
    pages = Math.max(1, Math.ceil(all.length / size));
  page = Math.max(0, Math.min(pages - 1, page));
  $('count').textContent = all.length + ' scores';
  $('empty-library').hidden = all.length !== 0;
  $('page-number').textContent =
    String(page + 1).padStart(2, '0') + ' / ' + String(pages).padStart(2, '0');
  $('prev').disabled = !page;
  $('next').disabled = page === pages - 1;
  $('score-list').replaceChildren(
    ...all.slice(page * size, (page + 1) * size).map((s) => {
      const b = el('button'),
        sw = el('span'),
        label = el('span');
      b.type = 'button';
      b.className = 'scoreitem';
      b.dataset.score = s.id;
      b.setAttribute('aria-pressed', String(s.id === scene().score));
      b.setAttribute('aria-label', s.name);
      sw.className = 'swatch';
      const [, paper, ink] = papers[forms[s.key].paper];
      sw.style.setProperty('--paper', paper);
      sw.style.setProperty('--ink', ink);
      sw.innerHTML = plate(s.key);
      label.append(
        el('b', $('collection').value ? gestures[s.move].name : forms[s.key].name),
        el('small', $('collection').value ? forms[s.key].name : gestures[s.move].name),
      );
      b.append(sw, label);
      b.onclick = () => {
        patch(audition(scene(), s));
      };
      return b;
    }),
  );
  if (focused)
    $('score-list')
      .querySelector(`[data-score="${focused}"]`)
      ?.focus({ preventScroll: true });
}
function paint() {
  const seek = -Math.round(scene().ms * progress);
  $('stage').style.setProperty('--seek', seek + 'ms');
  $('seek').value = Math.round(progress * 1000);
  $('clock').textContent = fmtTime(-seek);
  $('seek').setAttribute('aria-valuetext', fmtTime(-seek));
}
function stop() {
  cancelAnimationFrame(raf);
  playing = false;
  $('play').textContent = '▶ Play';
}
function tick(now) {
  progress = Math.min(1, (now - start) / scene().ms);
  paint();
  if (progress === 1) stop();
  else raf = requestAnimationFrame(tick);
}
function toggle() {
  if (playing) {
    stop();
    return;
  }
  if (progress >= 1) progress = 0;
  playing = true;
  $('play').textContent = 'Ⅱ Pause';
  start = performance.now() - progress * scene().ms;
  raf = requestAnimationFrame(tick);
}
function draw() {
  const s = chosen(),
    g = gestures[s.move];
  const [canUndo, canRedo] = history.available();
  $('undo').disabled = !canUndo;
  $('redo').disabled = !canRedo;
  sheet.textContent =
    sceneCSS(scene(), active) +
    (scene().trigger === 'still' ? '.stage .mat{animation:none!important}' : '');
  const still = reducedMotion.matches || scene().trigger === 'still';
  for (const id of ['play', 'seek', 'earlier', 'later']) $(id).disabled = still;
  $('motion-hint').hidden = !still;
  $('motion-hint').textContent = still
    ? reducedMotion.matches
      ? 'Still proof: your device requests reduced motion.'
      : 'Still proof: this section is set to Still plate.'
    : '';
  $('stage').classList.toggle('static-proof', still);
  $('stage').innerHTML = sceneHTML(scene(), active);
  $('canvas-meta').textContent = 'SECTION ' + String(active + 1).padStart(2, '0');
  $('plate-number').textContent = String(scores.indexOf(s) + 1).padStart(3, '0');
  $('score-note').textContent = s.name;
  $('share-url').hidden = true;
  $('share-url').value = '';
  $('motion-name').textContent = g.name;
  $('motion-note').textContent = g.note;
  $('end-time').textContent = fmtTime(scene().ms);
  $('tracks').replaceChildren(
    ...tracksFor(scene()).map((t, i) => {
      const line = el('div'),
        rail = el('span');
      line.className = 'track';
      rail.className = 'rail';
      line.append(el('span', ['Ground', 'Body', 'Trace'][i]), rail);
      for (const f of t) {
        const k = el('i');
        k.className = 'key';
        k.style.left = f[0] + '%';
        rail.append(k);
      }
      return line;
    }),
  );
  paint();
  library();
  for (const f of hooks.draw) f();
}
function travel(forward) {
  const change = forward ? history.redo(doc, active) : history.undo(doc, active);
  if (change) {
    set(...change, false);
    note(forward ? 'Edit restored.' : 'Edit undone.');
  }
}
listen('undo', 'click', () => travel(false));
listen('redo', 'click', () => travel(true));
document.addEventListener('keydown', (e) => {
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.repeat ||
    !(e.ctrlKey || e.metaKey) ||
    e.key.toLowerCase() !== 'z' ||
    e.target?.closest?.('input,textarea,select,[contenteditable="true"],dialog') ||
    document.querySelector('dialog[open]')
  )
    return;
  const forward = e.shiftKey;
  if (history.available()[forward ? 1 : 0]) {
    e.preventDefault();
    travel(forward);
  }
});
listen('find-score', 'input', () => {
  page = 0;
  library();
});
listen('collection', 'change', () => {
  page = 0;
  library();
});
listen('prev', 'click', () => {
  page--;
  library();
});
listen('next', 'click', () => {
  page++;
  library();
});
listen('seek', 'input', () => {
  stop();
  progress = Number($('seek').value) / 1000;
  paint();
});
listen('play', 'click', toggle);
listen('export', 'click', () => {
  download('index.html', site(doc), 'text/html;charset=utf-8');
  note('Downloaded index.html — open it offline or upload it to a static host.');
});
const desk = {
  $,
  el,
  listen,
  options,
  note,
  download,
  get: () => doc,
  index: () => active,
  scene,
  chosen,
  set,
  patch,
  draw,
  stop,
  toggle,
  position: () => progress,
  seek: (p) => {
    stop();
    progress = Math.max(0, Math.min(1, p));
    paint();
  },
  onDraw: (fn) => hooks.draw.push(fn),
  onChange: (fn) => hooks.change.push(fn),
};
install(desk);
reducedMotion.addEventListener('change', () => {
  stop();
  progress = 0;
  draw();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
draw();
function fromHash() {
  try {
    const s = linked(location.hash);
    if (!s) return;
    $('find-score').value = '';
    $('collection').value = s.key;
    page = Math.floor(visible().findIndex((v) => v.id === s.id) / size);
    patch(audition(scene(), s));
  } catch (e) {
    note(e.message);
  }
}
fromHash();
window.addEventListener('hashchange', fromHash);
const shareable = /^https?:$/.test(location.protocol);
if (!shareable) {
  $('share-score').textContent = 'Copy score ID';
  $('share-url').setAttribute('aria-label', 'Public score ID');
}
$('share-score').onclick = async () => {
  const s = chosen(),
    u = shareable ? link(location.href, s.id) : s.id;
  try {
    await navigator.clipboard.writeText(u);
    note(
      shareable ? 'Score bookmark copied. No site copy is included.' : 'Score ID copied.',
    );
  } catch {
    if (chosen() !== s) return;
    const field = $('share-url');
    field.hidden = false;
    field.value = u;
    field.focus();
    field.select();
    note(
      shareable
        ? 'Select and copy this public score bookmark.'
        : 'Select and copy this score ID.',
    );
  }
};
