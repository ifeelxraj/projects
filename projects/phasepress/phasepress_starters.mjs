import { project, sceneFrom } from './phasepress_project.mjs';
import { score } from './phasepress_library.mjs'; // Three real, editable editorial sequences; each balances copy, pace, palette and trigger.
const sets = {
  afterimage: {
    name: 'Afterimage Press',
    goal: 'Turn a printmaker’s portfolio into a compact exhibition catalogue. Introduce the practice, show an edition and close with a studio visit.',
    rows: [
      [
        'orbit-gather',
        'apricot',
        'split',
        'load',
        3500,
        88,
        '01 / PRINT STUDIO',
        'The line comes round.',
        'Ink, pressure and patient repetition. A portfolio of small editions made on a hand press.',
      ],
      [
        'loom-relay',
        'linen',
        'mirror',
        'scroll',
        4350,
        91,
        '02 / EDITION 04',
        'A woven interval.',
        'Two lines trade places at the edge of each sheet. Follow one across the edition.',
      ],
      [
        'petal-settle',
        'rose',
        'poster',
        'still',
        2900,
        68,
        '03 / OPEN STUDIO',
        'Visit the print room.',
        'The proofs are pinned in working order, from first registration to the last wash of ink.',
      ],
    ],
  },
  strata: {
    name: 'Strata Field Notes',
    goal: 'Create a field-journal microsite for an independent design researcher, moving from observation to an annotated finding.',
    rows: [
      [
        'dune-parallax',
        'moss',
        'mirror',
        'load',
        4750,
        74,
        'LOG 01 / LAND',
        'Read the drift.',
        'A notebook of wind-made surfaces. Each line records where a ridge held for one more day.',
      ],
      [
        'swell-tide',
        'lagoon',
        'split',
        'scroll',
        5900,
        94,
        'LOG 02 / WATER',
        'A slower register.',
        'A tide line earns its place on the map only after the next tide has passed.',
      ],
      [
        'facet-settle',
        'linen',
        'poster',
        'still',
        3500,
        50,
        'LOG 03 / ARCHIVE',
        'What stays.',
        'Three visits, one contour. The last drawing keeps the marks the water could not erase.',
      ],
    ],
  },
  aperture: {
    name: 'Aperture Sessions',
    goal: 'Write a two-part announcement for an experimental short-film programme. Give the opening a theatrical entrance and let the programme remain quiet.',
    rows: [
      [
        'aperture-unfold',
        'cobalt',
        'poster',
        'load',
        4300,
        106,
        'SCREENING ROOM / FIRST LIGHT',
        'An opening in the dark.',
        'An evening of short films about light: its edges, its delays and the rooms it leaves behind.',
      ],
      [
        'reel-pivot',
        'lilac',
        'split',
        'still',
        3250,
        85,
        'PROGRAMME / IN ORDER',
        'Three ways to see.',
        'Begin with a shadow study, move to a loop of reflections, and finish with a single unbroken take.',
      ],
    ],
  },
};
export const editions = Object.entries(sets).map(([id, { name, goal }]) => ({
  id,
  name,
  goal,
}));
export function starter(id) {
  if (!Object.hasOwn(sets, id)) throw Error('Choose a listed starter site.');
  const { name, rows } = sets[id];
  return project({
    version: 1,
    name,
    scenes: rows.map(([id, paper, layout, trigger, ms, power, eyebrow, title, body]) => ({
      ...sceneFrom(score(id)),
      paper,
      layout,
      trigger,
      ms,
      power,
      eyebrow,
      title,
      body,
    })),
  });
}
export function starterDesk(d) {
  d.$('archive').insertAdjacentHTML(
    'beforeend',
    '<button type="button" class="starter-btn" id="start-sites">Browse starter sites ↗</button>',
  );
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="start-dialog" aria-labelledby="start-title"><div class="row"><h2 id="start-title">Start with a site</h2><button type="button" id="start-close">Close</button></div><p>Choose a complete sequence to edit, not just a colour theme. Applying it replaces the canvas; Undo returns to your previous site.</p><label for="starter-id">Edition</label><select id="starter-id"></select><p id="starter-goal"></p><ol id="starter-scenes"></ol><button type="button" class="solid" id="use-starter">Use this site</button></dialog>`,
  );
  d.options(
    d.$('starter-id'),
    editions.map((e) => [e.id, e.name]),
  );
  function inspect() {
    const id = d.$('starter-id').value,
      choice = editions.find((e) => e.id === id);
    d.$('starter-goal').textContent = choice.goal;
    d.$('starter-scenes').replaceChildren(
      ...starter(id).scenes.map((s) => d.el('li', s.title)),
    );
  }
  d.listen('start-sites', 'click', () => {
    inspect();
    d.$('start-dialog').showModal();
  });
  d.listen('start-close', 'click', () => d.$('start-dialog').close());
  d.listen('starter-id', 'change', inspect);
  d.listen('use-starter', 'click', () => {
    const id = d.$('starter-id').value;
    d.set(starter(id), 0);
    d.$('brief-goal').value = editions.find((e) => e.id === id).goal;
    d.$('start-dialog').close();
    d.note('Starter loaded. All copy, materials and motion are editable.');
  });
}
