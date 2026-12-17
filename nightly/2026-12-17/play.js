(() => {
  'use strict';
  const app = globalThis.NightGame,
    { meta, policy, inspect } = app,
    cards = globalThis.NightCards;
  const $ = (id) => document.getElementById(id),
    json = (x) => JSON.stringify(x, null, 2);
  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function button(label, fn) {
    const b = el('button', label, 'quiet');
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function saveText(name, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob),
      a = el('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function readDraft() {
    if ($('editor').value.length > 30000)
      throw new Error('Keep the record under 30,000 characters.');
    return JSON.parse($('editor').value);
  }
  function validDraft() {
    const draft = readDraft();
    const result = inspect(draft);
    if (!result.ok) throw new Error('Resolve the failed checks before exporting.');
    return draft;
  }
  let index = 0,
    card,
    extension = { changed() {}, load() {} };
  document.title = meta.name + ' · Fieldwork';
  document.body.dataset.topic = meta.kind;
  $('name').textContent = meta.name;
  $('edition').textContent = meta.day + ' / IST';
  $('topic').textContent = meta.label.toUpperCase();
  $('purpose').textContent = meta.purpose;
  $('count').textContent = `${cards.length} case files`;
  $('policy').textContent = policy;
  $('question').textContent = meta.question;
  function evaluate() {
    const list = $('findings');
    list.replaceChildren();
    try {
      const result = inspect(readDraft());
      $('verdict').textContent = result.ok
        ? 'Meets this edition’s criteria.'
        : 'Needs review.';
      result.checks.forEach((c) => {
        const li = el('li');
        li.dataset.pass = c.pass;
        li.append(
          el('strong', (c.pass ? 'Pass · ' : 'Review · ') + c.label),
          el('span', c.detail),
        );
        list.append(li);
      });
    } catch (e) {
      $('verdict').textContent = 'Cannot read record: ' + e.message;
    }
  }
  $('review-download').addEventListener('click', () => {
    try {
      const report = inspect(readDraft());
      const note = [
        meta.name + ' · ' + meta.day,
        meta.label,
        '',
        policy,
        '',
        report.ok ? 'Meets this profile.' : 'Needs review.',
        ...report.checks.map(
          (c) => `${c.pass ? 'PASS' : 'REVIEW'} · ${c.label}: ${c.detail}`,
        ),
        '',
        'Educational review of supplied data; no live verification performed.',
      ];
      saveText('fieldwork-review.txt', note.join('\n') + '\n', 'text/plain');
    } catch (e) {
      $('verdict').textContent = 'Cannot export: ' + e.message;
    }
  });
  function load(value) {
    $('editor').value = json(value);
    extension.changed();
    evaluate();
    extension.load(value);
  }
  $('evaluate').addEventListener('click', evaluate);
  $('starter').addEventListener('click', () => load(card.records[card.answer]));
  $('editor').addEventListener('input', () => {
    extension.changed();
    $('verdict').textContent = 'Edited. Evaluate the new record.';
    $('findings').replaceChildren();
  });
  function reset() {
    $('records')
      .querySelectorAll('input')
      .forEach((x) => (x.checked = false));
    $('status').textContent = 'Inspect the three candidates. Exactly one meets the brief.';
  }
  function open(i) {
    index = i;
    card = cards[i];
    $('deck').value = String(i);
    $('card-title').textContent = card.title;
    $('records').replaceChildren();
    card.records.forEach((record, j) => {
      const letter = String.fromCharCode(65 + j),
        article = el('article'),
        radio = el('input');
      radio.type = 'radio';
      radio.name = 'decision';
      radio.value = String(j);
      const label = el('label');
      label.append(radio, el('span', 'Candidate ' + letter));
      const details = el('details');
      details.append(el('summary', 'Inspect evidence'), el('pre', json(record)));
      article.append(
        label,
        details,
        button('Load ' + letter + ' in workbench', () => {
          load(record);
          $('workbench').focus();
        }),
      );
      $('records').append(article);
    });
    $('previous').disabled = i === 0;
    $('next').disabled = i === cards.length - 1;
    reset();
    load(card.records[card.answer]);
  }
  function fromHash() {
    const m = /^#card-([1-9]\d*)$/.exec(location.hash);
    open(m && Number(m[1]) <= cards.length ? Number(m[1]) - 1 : 0);
  }
  function go(i) {
    location.hash = 'card-' + (i + 1);
  }
  cards.forEach((c, i) => $('deck').add(new Option(`${i + 1}. ${c.title}`, String(i))));
  $('deck').addEventListener('change', () => go(Number($('deck').value)));
  $('previous').addEventListener('click', () => go(index - 1));
  $('next').addEventListener('click', () => go(index + 1));
  $('reset').addEventListener('click', reset);
  $('hint').addEventListener('click', () => {
    const i = card.witness.findIndex(Boolean);
    const c = inspect(card.records[i]).checks.find((x) => !x.pass);
    $('status').textContent =
      'Hint: compare the evidence for “' + c.label + '” to the brief.';
  });
  $('decide').addEventListener('click', () => {
    const n = $('records').querySelector('input:checked');
    if (!n) {
      $('status').textContent = 'Pick a candidate first.';
      return;
    }
    const failed = inspect(card.records[Number(n.value)]).checks.filter((c) => !c.pass);
    $('status').textContent = failed.length
      ? 'Needs review: ' + failed.map((c) => c.label + ' — ' + c.detail).join('; ')
      : 'Case solved. This candidate meets every criterion.';
  });
  const pane = $('special');
  // The compiler inserts only this edition's optional, reviewed creative workspace.
$('work-title').textContent = 'Test a tool input';
pane.className = 'special-pane';
const source = el('textarea'),
  output = el('pre'),
  tip = el('p');
source.id = 'source-note';
source.maxLength = 4000;
source.rows = 3;
output.id = 'tool-pack';
tip.setAttribute('role', 'status');
const label = el('label', 'Source note for Claude');
label.htmlFor = source.id;
function pack() {
  return app.toolPack(source.value);
}
function refresh() {
  try {
    output.textContent = json(pack());
    tip.textContent = 'Ready to use as a prompt pack.';
  } catch (e) {
    output.textContent = '';
    tip.textContent = e.message;
  }
}
pane.append(
  el('h3', 'Claude tool pack'),
  el(
    'p',
    'This is a local prompt and tool-definition builder. No API call, model response or tool execution occurs. Use public or invented notes.',
  ),
  label,
  source,
  button('Build tool pack', refresh),
  button('Download tool pack', () => {
    try {
      saveText('claude-tool-pack.json', json(pack()), 'application/json');
    } catch (e) {
      tip.textContent = e.message;
    }
  }),
  tip,
  output,
);
source.addEventListener('input', () => {
  output.textContent = '';
  tip.textContent = 'Rebuild to preview the updated note.';
});
extension = {
  changed() {},
  load(d) {
    source.value =
      'Prepare ' + meta.rules.task + ' from this fictional catalog note: ' + json(d);
    refresh();
  },
};
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
