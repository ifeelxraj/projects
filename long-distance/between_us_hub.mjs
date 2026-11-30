import { spaces, byCategory } from './shared/between_us_spaces.mjs';
import { el } from './shared/between_us_dom.mjs';

const grid = document.querySelector('#space-list'),
  tabs = document.querySelector('#filters');
function show(category) {
  for (const b of tabs.children)
    b.setAttribute('aria-pressed', String(b.textContent === category));
  grid.replaceChildren(
    ...byCategory(spaces, category).map((s) =>
      el(
        'a',
        { class: 'space-card ' + s.tone, href: `${s.slug}/` },
        el(
          'div',
          { class: 'art' },
          el('img', { src: `${s.slug}/${s.art}`, alt: '', loading: 'lazy' }),
          el('small', {}, s.badge),
        ),
        el(
          'div',
          { class: 'card-body' },
          el('span', { class: 'eyebrow' }, s.category),
          el('h3', {}, s.name),
          el('p', {}, s.description),
          el('strong', {}, s.cta + ' ↗'),
        ),
      ),
    ),
  );
}
for (const cat of ['All spaces', ...new Set(spaces.map((s) => s.category))])
  tabs.append(el('button', { type: 'button', onclick: () => show(cat) }, cat));
show('All spaces');
