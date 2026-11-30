import { el } from '../shared/between_us_dom.mjs';
import {
  actionButton as btn,
  $,
  options,
  attempt,
  report,
  command,
  submit,
} from '../shared/between_us_forms.mjs';
import { localToday, prettyDay } from '../shared/between_us_dates.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import {
  letters,
  save,
  unseal,
  occasions,
  eligible,
  mailbox,
} from './open_when_letters.mjs';
import { promptFor } from './open_when_prompts.mjs';
import { pack, unpack } from './open_when_post.mjs';
import {
  fragmentLink,
  fragmentValue,
  copyText,
  revealCopy,
} from '../shared/between_us_share.mjs';
import { seal, unlock } from './open_when_seal.mjs';
import { download } from '../shared/between_us_files.mjs';
import { backupPanel } from '../shared/between_us_backup_panel.mjs';

const book = notebook('open-when', letters, () => []);
let writing = null,
  rows = [],
  original = null;
options(
  $('occasion'),
  occasions.map((v) => [v, v]),
);
function fill(e) {
  writing = e?.id || null;
  original = e ? JSON.stringify(e) : null;
  $('desk-title').textContent = e ? 'Revise your envelope' : 'Write an envelope';
  $('title').value = e?.title || '';
  $('body-text').value = e?.body || '';
  $('signature').value = e?.signature || '';
  $('after').value = e?.after || '';
  $('occasion').value = e?.occasion || 'just because';
  paintPrompt();
}
function value() {
  return {
    id: writing || uniqueId(),
    title: $('title').value,
    body: $('body-text').value,
    after: $('after').value,
    occasion: $('occasion').value,
    signature: $('signature').value,
  };
}
submit('write', () => {
  const v = value();
  book.update((list) => {
    const prior = list.find((e) => e.id === writing);
    if (writing && JSON.stringify(prior ?? null) !== original)
      throw new Error(
        'The envelope changed in another tab. Copy your draft, then reopen it before saving.',
      );
    return save(list, { ...prior, ...v });
  });
  fill();
  redraw();
  report('Envelope saved in this browser.');
});
command('new', () => fill());
function actions(e) {
  return el(
    'div',
    { class: 'row' },
    btn('Send envelope', () => send(e)),
    btn('Discard', () => {
      if (
        !confirm(
          'Discard “' +
            e.title +
            '” from this browser? Links already shared are not revoked.',
        )
      )
        return;
      book.update((list) => list.filter((v) => v.id !== e.id));
      if (writing === e.id) fill();
      redraw();
      report('Local envelope discarded.');
    }),
    btn(e.opened ? 'Read again' : 'Open letter', () => read(e), !eligible(e, localToday())),
    e.box === 'written'
      ? btn('Revise', () => {
          fill(e);
          $('title').focus();
        })
      : null,
  );
}
function selection() {
  return mailbox(rows, {
    box: $('box').value,
    occasion: $('occasion-filter').value,
    query: $('query').value,
    onlyReady: $('ready').checked,
    today: localToday(),
  });
}
function redraw() {
  rows = book.read();
  const list = selection();
  $('mail').replaceChildren(
    ...(list.length
      ? list.map((e) =>
          el(
            'article',
            { class: 'list-row' },
            el('span', { class: 'eyebrow' }, 'Open when ' + e.occasion),
            el('h3', {}, e.title),
            e.after
              ? el('p', { class: 'small' }, 'Open on or after ' + prettyDay(e.after))
              : null,
            el(
              'p',
              { class: 'small' },
              e.box === 'written' ? 'From your writing desk' : 'Received from a link',
            ),
            actions(e),
          ),
        )
      : [
          el(
            'p',
            { class: 'empty' },
            'Your letterbox is quiet. Write your first envelope.',
          ),
        ]),
  );
}
queueMicrotask(() =>
  attempt(() => {
    fill();
    redraw();
  }),
);

let turn = 0;
function paintPrompt() {
  $('prompt').textContent = promptFor($('occasion').value, turn);
}
$('occasion').onchange = () => {
  turn = 0;
  paintPrompt();
};
command('another', () => {
  turn++;
  paintPrompt();
});
let reading = null;
function read(e) {
  const updated = book.update((list) => unseal(list, e.id, localToday()));
  reading = updated.find((v) => v.id === e.id);
  $('read-title').textContent = reading.title;
  $('read-body').textContent = reading.body;
  $('read-sign').textContent = reading.signature;
  $('read-date').textContent = 'First opened ' + prettyDay(reading.opened);
  $('reader').showModal();
  redraw();
}
command('close', () => $('reader').close());
$('reader').onclose = () => {
  reading = null;
  $('read-body').textContent = '';
};
options($('occasion-filter'), [['', 'All occasions'], ...occasions.map((v) => [v, v])]);
for (const id of ['box', 'occasion-filter', 'ready'])
  $(id).onchange = () => attempt(redraw);
$('query').oninput = () => attempt(redraw);
let sending = null;
function send(e) {
  sending = e;
  $('protect').checked = false;
  $('pass-wrap').hidden = true;
  $('pass').value = '';
  $('send-title').textContent = e.title;
  $('link-wrap').hidden = true;
  $('link').value = '';
  $('send-dialog').showModal();
}
async function makeLink() {
  const token = pack(sending);
  if (!$('protect').checked) return fragmentLink(location.href, 'letter', token);
  return fragmentLink(location.href, 'sealed', await seal(token, $('pass').value));
}
command('copy', async () => {
  const link = await makeLink();
  $('link-wrap').hidden = false;
  revealCopy($('link'), link);
  if (await copyText(link)) report('Letter link copied.');
});
command('cancel-send', () => $('send-dialog').close());
function clearArrival() {
  history.replaceState(null, '', location.pathname);
  $('arrival').replaceChildren();
}
function arrival(e) {
  $('arrival').replaceChildren(
    el(
      'section',
      { class: 'panel' },
      el('div', { class: 'eyebrow' }, 'An envelope arrived'),
      el('h2', {}, e.title),
      el('p', {}, 'Open when ' + e.occasion + (e.after ? ' · ' + prettyDay(e.after) : '')),
      el(
        'p',
        { class: 'small' },
        'The message has not been opened or added to this device.',
      ),
      btn('Keep in my letterbox', () => {
        book.update((list) => save(list, e));
        clearArrival();
        redraw();
        report('Envelope kept. Open it from your letterbox.');
      }),
      btn('Dismiss', clearArrival),
    ),
  );
}
function inspect() {
  const encrypted = fragmentValue(location.hash, 'sealed');
  if (encrypted) {
    const pass = el('input', { type: 'password', autocomplete: 'off', maxlength: 256 });
    $('arrival').replaceChildren(
      el(
        'section',
        { class: 'panel' },
        el('h2', {}, 'A sealed envelope arrived'),
        el(
          'p',
          {},
          'Ask your partner for the separate passphrase. Nothing is saved until you choose to keep it.',
        ),
        el('label', {}, 'Passphrase', pass),
        btn('Unlock invitation', async () => {
          const token = await unlock(encrypted, pass.value);
          pass.value = '';
          arrival(unpack(token, uniqueId()));
        }),
        btn('Dismiss', clearArrival),
      ),
    );
    return;
  }
  const token = fragmentValue(location.hash, 'letter');
  if (token) arrival(unpack(token, uniqueId()));
}
queueMicrotask(() => attempt(inspect));
$('protect').onchange = () => {
  $('pass-wrap').hidden = !$('protect').checked;
  $('link-wrap').hidden = true;
  $('link').value = '';
};
$('send-dialog').onclose = () => {
  sending = null;
  $('pass').value = '';
  $('link').value = '';
};
command('save-text', () => {
  if (reading)
    download(
      'open-when-letter.txt',
      [
        reading.title,
        'Open when ' + reading.occasion,
        '',
        reading.body,
        '',
        reading.signature,
      ].join('\n'),
      'text/plain;charset=utf-8',
    );
});
backupPanel($('backup'), {
  space: 'open-when',
  book,
  validate: letters,
  refresh: () => {
    fill();
    redraw();
  },
});
