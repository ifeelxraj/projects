/* Offline classic scripts also work when index.html is opened directly from disk. */
(() => {
  'use strict';
  const { meta, calculate, step } = globalThis.NightGame,
    cards = globalThis.NightCards;
  const $ = (id) => document.getElementById(id);
  function el(tag, copy, style) {
    const n = document.createElement(tag);
    if (copy !== undefined) n.textContent = copy;
    if (style) n.className = style;
    return n;
  }
  const button = (label, action) => {
    const n = el('button', label);
    n.type = 'button';
    n.addEventListener('click', action);
    return n;
  };
  const msg = (s) => {
    $('status').textContent = s;
  };
  const planner = ['planner', 'agenda'].includes(meta.kind),
    lamps = meta.kind === 'lantern';
  const fmt = (n) => new Intl.NumberFormat('en', { maximumFractionDigits: 3 }).format(n);
  document.title = `${meta.name} · Night School for Two`;
  $('name').textContent = meta.name;
  $('edition').textContent = meta.day + ' / IST';
  $('purpose').textContent = meta.purpose;
  $('kind').textContent = planner
    ? 'Planning desk + challenges'
    : lamps
      ? 'Co-op switchboard'
      : 'Co-op keepsake puzzle';
  function inputLabel(field, input) {
    const label = el('label', `${field.label} (${field.unit})`);
    label.append(input);
    return label;
  }
  if (planner) {
    $('calculator').hidden = false;
    const inputs = meta.rules.inputs.map((field, i) => {
      const n = el('input');
      Object.assign(n, {
        type: 'number',
        min: 1,
        max: 10000,
        step: 1,
        required: true,
        value: meta.rules.example.values[i],
      });
      $('fields').append(inputLabel(field, n));
      return n;
    });
    function estimate() {
      try {
        $('estimate').textContent = calculate(inputs.map((n) => n.valueAsNumber))
          .map(
            (v, i) =>
              `${meta.rules.outputs[i].label}: ${fmt(v)} ${meta.rules.outputs[i].unit}`,
          )
          .join(' · ');
        if (meta.kind === 'agenda') {
          const old = $('run-sheet');
          if (old) old.remove();
          const sheet = el('div');
          sheet.id = 'run-sheet';
          sheet.append(el('h3', 'Your timed run sheet'));
          const lanes = el('ol');
          for (const timing of globalThis.NightGame.timeline(
            inputs.map((n) => n.valueAsNumber),
          )) {
            const r = meta.rules.rounds[timing.round],
              li = el('li');
            li.append(
              el('strong', `Minute ${timing.start}: work in parallel`),
              el('p', `Your list: ${r.you.join('; ')}.`),
              el('p', `Their list: ${r.partner.join('; ')}.`),
              el('p', `Minute ${timing.meet}–${timing.end}, together: ${r.meet}`),
            );
            lanes.append(li);
          }
          sheet.append(lanes);
          $('calculator').append(sheet);
        }
      } catch (e) {
        $('estimate').textContent = e.message;
      }
    }
    $('plan-form').addEventListener('submit', (e) => {
      e.preventDefault();
      estimate();
    });
    estimate();
  }
  let index,
    card,
    state,
    trail = [],
    picks = [],
    hinted = 0;
  cards.forEach((c, i) => $('deck').add(new Option(`${i + 1}. ${c.title}`, i)));
  const completed = () =>
    planner
      ? picks.length === 3 && calculate(picks).every((x, i) => x === card.target[i])
      : state === (lamps ? card.goal : 'ABCDEFG');
  function board() {
    const root = $('board');
    root.replaceChildren();
    if (planner) {
      const clues = el('div', undefined, 'clues');
      meta.rules.outputs.forEach((o, i) =>
        clues.append(
          el('p', `Partner ${i + 1} · ${o.label}: ${fmt(card.target[i])} ${o.unit}`),
        ),
      );
      const fields = el('div', undefined, 'fields');
      card.options.forEach((opts, i) => {
        const s = el('select');
        opts.forEach((n) => s.add(new Option(String(n), n)));
        s.value = picks[i];
        s.addEventListener('change', () => {
          picks[i] = Number(s.value);
          msg('Choices updated. Check your plan when you’re ready.');
        });
        fields.append(inputLabel(meta.rules.inputs[i], s));
      });
      root.append(clues, fields);
    } else if (lamps) {
      const boards = el('div', undefined, 'boards');
      for (const [title, bits] of [
        ['Your board', state],
        ['Aim for', card.goal],
      ]) {
        const group = el('section');
        group.append(el('h3', title));
        const grid = el('div', undefined, 'bank');
        for (let i = 0; i < 12; i++) {
          const on = !!(bits & (1 << i));
          const cell = el('span', `${on ? '●' : '○'} ${i + 1}`, 'lamp' + (on ? ' on' : ''));
          cell.setAttribute('aria-label', `Lamp ${i + 1} ${on ? 'on' : 'off'}`);
          grid.append(cell);
        }
        group.append(grid);
        boards.append(group);
      }
      root.append(boards);
    } else {
      root.append(el('h3', 'Your keepsakes · goal A B C D E F G'));
      const strip = el('div', undefined, 'strip');
      [...state].forEach((ch) => strip.append(el('span', ch, 'tile')));
      root.append(strip);
    }
    $('undo').hidden = planner;
    $('undo').disabled = !trail.length;
  }
  function reset() {
    state = lamps ? 0 : card.start;
    picks = planner ? card.options.map((row) => row[0]) : [];
    hinted = 0;
    trail = [];
    board();
    msg(
      planner
        ? 'Compare the two clues, then choose one set of quantities.'
        : `A shortest solution takes ${card.answer.length} moves.`,
    );
  }
  function play(i) {
    trail.push(state);
    state = step(state, i);
    board();
    msg(
      completed()
        ? `Solved together in ${trail.length} moves!`
        : `${trail.length} moves made. It’s the other partner’s turn.`,
    );
  }
  function openCard(i) {
    index = i;
    card = cards[i];
    $('deck').value = i;
    $('number').textContent = `ACTIVITY ${i + 1} / ${cards.length}`;
    $('card-title').textContent = card.title;
    $('directions').textContent = planner
      ? 'Each partner reads one clue. Find the only plan that satisfies both, using the choices on the desk.'
      : lamps
        ? 'Take turns flipping switches. Each one toggles all the lamps named on its button, even those already lit. Match the target constellation.'
        : 'Take turns choosing a move. Numbers are positions from left to right. A pass moves each keepsake to the next named position, with the last returning to the first.';
    const controls = $('moves');
    controls.replaceChildren();
    if (planner)
      controls.append(
        button('Check our plan', () =>
          msg(
            completed()
              ? 'Solved together — both clues match!'
              : 'Not quite; use both clues. Try another set of quantities.',
          ),
        ),
      );
    else
      meta.rules.labels.forEach((label, j) =>
        controls.append(button(label, () => play(j))),
      );
    $('previous').disabled = !i;
    $('next').disabled = i === cards.length - 1;
    reset();
  }
  function fromHash() {
    const m = /^#card-([1-9]\d*)$/.exec(location.hash);
    openCard(m && Number(m[1]) <= cards.length ? Number(m[1]) - 1 : 0);
  }
  function go(n) {
    location.hash = `card-${n + 1}`;
  }
  $('deck').addEventListener('change', () => go(Number($('deck').value)));
  $('previous').addEventListener('click', () => go(index - 1));
  $('next').addEventListener('click', () => go(index + 1));
  $('reset').addEventListener('click', reset);
  $('undo').addEventListener('click', () => {
    if (trail.length) {
      state = trail.pop();
      board();
      msg('Last move undone.');
    }
  });
  $('hint').addEventListener('click', () => {
    if (completed())
      return msg('Already solved! Choose another activity when you’re ready.');
    if (planner) {
      const i = picks.findIndex((n, j) => n !== card.answer[j]);
      msg(`Hint: try ${card.answer[i]} for “${meta.rules.inputs[i].label}”.`);
    } else {
      const prefix = card.answer.slice(0, ++hinted);
      msg(
        `From the starting board: ${prefix.map((n) => meta.rules.labels[n]).join('; then ')}. Use Start again to replay this route.`,
      );
    }
  });
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
