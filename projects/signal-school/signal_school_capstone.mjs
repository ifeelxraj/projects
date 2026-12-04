export const routes = {
  screening: {
    name: 'Open a community screening',
    stops: [
      [
        'storyboard.kiosk.084',
        'Check the framing and reading time before assigning an edit slot.',
      ],
      ['sound.radio.047', 'Proof the companion audio programme against its slot.'],
      ['inclusive.kiosk.116', 'Verify the touch and reading gates at the venue.'],
      ['motion.film.026', 'Decide whether the announcement page is ready to publish.'],
    ],
  },
  reading: {
    name: 'Launch a public reading room',
    stops: [
      ['sources.archive.053', 'Review the provenance behind the introductory label.'],
      ['pipelines.stock.018', 'Check the reproducibility of the inventory import.'],
      ['solar.shelf.097', 'Review the energy ledger for the display.'],
      ['together.lantern.041', 'Protect both contributors’ windows for the opening event.'],
    ],
  },
  service: {
    name: 'Hand over a dependable service',
    stops: [
      ['contracts.index.066', 'Confirm that the proposed catalogue tool stays read-only.'],
      ['release.reader.033', 'Check the synthetic rollout before broadening the trial.'],
      ['response.shift.099', 'Identify missing handoff evidence at a shift change.'],
      ['recovery.catalog.058', 'Proof the fictional continuity rehearsal.'],
    ],
  },
};
export function tour(key) {
  const route =
    key === 'all'
      ? { name: 'Complete field day', stops: Object.values(routes).flatMap((r) => r.stops) }
      : Object.hasOwn(routes, key)
        ? routes[key]
        : null;
  if (!route) throw Error('Unknown field assignment.');
  let at = 0,
    passed = false,
    done = false;
  return {
    name: route.name,
    length: route.stops.length,
    step: () => ({ at, passed, done, stop: route.stops[at] }),
    grade(r) {
      if (!done && r.id === route.stops[at][0] && !r.missed.length && !r.extra.length)
        passed = true;
    },
    next() {
      if (!passed || done) throw Error('Finish an exact review at this checkpoint.');
      if (at === route.stops.length - 1) {
        done = true;
        return null;
      }
      passed = false;
      return route.stops[++at][0];
    },
  };
}
export function capstoneDesk(d) {
  const s = d.module(
    'capstone-room',
    'Field assignments',
    'Apply several disciplines to one scenario. An exact checked review unlocks the next stop; there are no online awards or public activity posts.',
  );
  s.insertAdjacentHTML(
    'beforeend',
    '<label class="dialog-field">Choose route<select id="tour-id"></select></label><div class="actions"><button id="tour-start">Start assignment</button><button id="tour-next" disabled>Next checkpoint</button><button id="tour-end" disabled>Leave</button></div><p id="tour-status" class="readout" role="status"></p>',
  );
  d.options(
    d.$('tour-id'),
    [
      ...Object.entries(routes).map(([id, v]) => [id, v.name]),
      ['all', 'Complete field day · 12 stops'],
    ],
    'screening',
  );
  let active = null;
  function draw() {
    const q = active?.step(),
      away = q && d.get().row.id !== q.stop[0];
    d.$('tour-start').disabled = !!q && !q.done;
    d.$('tour-id').disabled = !!q && !q.done;
    d.$('tour-end').disabled = !q;
    d.$('tour-next').disabled = !q || q.done || (!away && !q.passed);
    d.$('tour-next').textContent =
      away && q && !q.done ? 'Return to checkpoint' : 'Next checkpoint';
    d.$('tour-status').textContent = !q
      ? 'Choose a four-stop assignment or the complete route.'
      : q.done
        ? `Complete: ${active.name} · ${active.length} exact reviews.`
        : `${active.name} · ${q.at + 1}/${active.length} — ${q.stop[1]} ${q.passed ? 'Checkpoint cleared.' : 'Check an exact review to proceed.'}`;
  }
  async function jump(id) {
    const [c, m, n] = id.split('.');
    await d.open(c, m, +n);
    d.note('Assignment checkpoint: ' + active.step().stop[1]);
  }
  d.listen('tour-start', 'click', async () => {
    active = tour(d.$('tour-id').value);
    await jump(active.step().stop[0]);
    draw();
  });
  d.listen('tour-next', 'click', async () => {
    const id =
      active.step().stop[0] !== d.get().row.id ? active.step().stop[0] : active.next();
    if (id) await jump(id);
    draw();
  });
  d.listen('tour-end', 'click', () => {
    active = null;
    draw();
  });
  d.onGrade((r) => {
    active?.grade(r);
    draw();
  });
  d.onCase(draw);
}
