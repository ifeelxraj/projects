import { el } from './between_us_dom.mjs';
import { attempt, report } from './between_us_forms.mjs';
import { exportBook, inspectBackup } from './between_us_backup.mjs';

export function backupPanel(
  host,
  { space, book, validate, refresh, max, describe = (v) => `${v.length} entries` },
) {
  const button = (name, fn) =>
    el('button', { type: 'button', class: 'subtle', onclick: () => attempt(fn) }, name);
  const file = el('input', { type: 'file', accept: '.json,application/json' }),
    preview = el('p', { class: 'small' });
  let staged = null;
  const restore = button('Replace with reviewed backup', () => {
    if (
      staged === null ||
      !confirm('Replace this space on this device with the reviewed backup?')
    )
      return;
    book.replace(staged);
    staged = null;
    file.value = '';
    preview.textContent = '';
    restore.disabled = true;
    refresh();
    report('Backup restored on this device.');
  });
  restore.disabled = true;
  file.onchange = () =>
    attempt(async () => {
      staged = null;
      restore.disabled = true;
      preview.textContent = '';
      const picked = file.files[0];
      if (!picked) return;
      const value = await inspectBackup(picked, space, validate, max);
      if (file.files[0] !== picked) return;
      staged = value;
      preview.textContent = 'Ready to restore: ' + describe(value);
      restore.disabled = false;
    });
  host.replaceChildren(
    el(
      'details',
      { class: 'panel' },
      el('summary', {}, 'Device backup & privacy'),
      el(
        'p',
        {},
        'Backups are readable files, not encrypted. Keep them somewhere private.',
      ),
      button('Download private backup', () => exportBook(space, book)),
      el('label', {}, 'Review a backup to restore', file),
      preview,
      restore,
      el('hr'),
      button('Erase this space on this device', () => {
        if (
          !confirm(
            'Permanently erase all saved entries in this space on this device? This cannot be undone.',
          )
        )
          return;
        book.clear();
        staged = null;
        file.value = '';
        preview.textContent = '';
        restore.disabled = true;
        refresh();
        report('This space was erased on this device.');
      }),
    ),
  );
}
