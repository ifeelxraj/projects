import { el } from '../shared/between_us_dom.mjs';
import {
  actionButton as btn,
  $,
  attempt,
  options,
  submit,
  command,
  report,
} from '../shared/between_us_forms.mjs';
import { notebook } from '../shared/between_us_notebook.mjs';
import { prettyDay, localToday } from '../shared/between_us_dates.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';
import {
  empty,
  shelfData,
  addAlbum,
  renameAlbum,
  removeAlbum,
  addPhoto,
  updatePhoto,
  removePhoto,
  movePhoto,
  gallery,
  storageUse,
} from './pocket_album_model.mjs';
import { preparePhoto } from './pocket_album_image.mjs';
import { parcel, inspectParcel, receive } from './pocket_album_parcel.mjs';
import { download, readJson } from '../shared/between_us_files.mjs';
import { backupPanel } from '../shared/between_us_backup_panel.mjs';
import { fragmentValue } from '../shared/between_us_share.mjs';
import { dayNumber } from '../shared/between_us_dates.mjs';

const book = notebook('pocket-album', shelfData, empty);
let data = empty(),
  active = 'us',
  editing = null;
function redraw() {
  data = book.read();
  if (!data.albums.some((a) => a.id === active)) active = data.albums[0].id;
  options(
    $('album'),
    data.albums.map((a) => [a.id, a.name]),
  );
  $('album').value = active;
  $('gallery-heading').textContent = data.albums.find((a) => a.id === active).name;
  $('delete-album').disabled = data.albums.length <= 1;
  $('usage').textContent =
    `${data.photos.length} saved photos · ${storageUse(data).percent}% of this app’s photo budget. Browser limits may differ.`;
  $('rename').value = $('gallery-heading').textContent;
  showGallery();
}
function visible() {
  const filters = {
    query: $('find').value,
    order: $('sort').value,
    date: $('filter-date').value,
    favorites: $('stars').checked,
  };
  return gallery(data, $('all-albums').checked ? null : active, filters);
}
function card(p) {
  return el(
    'article',
    { class: 'photo-card' },
    el('img', { src: p.image, alt: p.alt || p.caption, loading: 'lazy' }),
    el('h3', {}, p.caption),
    el('p', { class: 'small' }, prettyDay(p.date)),
    actions(p),
  );
}
function showGallery() {
  const list = visible();
  $('gallery').replaceChildren(
    ...(list.length
      ? list.map(card)
      : [
          el(
            'p',
            { class: 'empty' },
            'An empty pocket. Add a photo or try a different filter.',
          ),
        ]),
  );
}
$('album').onchange = () => {
  active = $('album').value;
  resetForm();
  attempt(redraw);
};
submit('album-form', () => {
  const id = uniqueId();
  book.update((s) => addAlbum(s, $('album-name').value, id));
  active = id;
  $('album-name').value = '';
  redraw();
  report('Album created.');
});
submit('photo-form', async () => {
  if (editing) {
    const fields = {
      album: $('destination').value,
      date: $('date').value,
      caption: $('caption').value,
      alt: $('alt').value,
    };
    book.update((s) => updatePhoto(s, editing, fields));
    resetForm();
    redraw();
    report('Memory updated.');
    return;
  }
  const id = uniqueId(),
    album = active,
    date = $('date').value,
    caption = $('caption').value,
    alt = $('alt').value,
    image = await preparePhoto($('file').files[0]);
  book.update((s) => addPhoto(s, { id, album, date, caption, alt, image }));
  $('photo-form').reset();
  $('date').value = localToday();
  redraw();
  report('Memory saved on this device.');
});
$('date').value = localToday();
queueMicrotask(() => attempt(redraw));

submit('rename-form', () => {
  book.update((s) => renameAlbum(s, active, $('rename').value));
  redraw();
  report('Album renamed.');
});
command('delete-album', () => {
  const count = gallery(data, active).length;
  if (
    !confirm(
      `Delete “${$('gallery-heading').textContent}” and its ${count} photos from this device?`,
    )
  )
    return;
  book.update((s) => removeAlbum(s, active));
  redraw();
  report('Album and its photos removed.');
});
$('find').oninput = showGallery;
$('sort').onchange = showGallery;
function actions(p) {
  const group = gallery(data, p.album),
    index = group.findIndex((e) => e.id === p.id),
    manual = $('sort').value === 'album' && !$('all-albums').checked;
  const step = (d, label) =>
    btn(
      label,
      () => {
        book.update((s) => movePhoto(s, p.id, d));
        redraw();
      },
      !manual || index + d < 0 || index + d >= group.length,
    );
  return el(
    'div',
    { class: 'row' },
    btn('View photo', () => openView(p.id)),
    step(-1, 'Earlier ↑'),
    step(1, 'Later ↓'),
    btn('Edit', () => editForm(p)),
    btn('Remove', () => {
      if (!confirm('Remove “' + p.caption + '” from this device?')) return;
      book.update((s) => removePhoto(s, p.id));
      if (editing === p.id) resetForm();
      redraw();
      report('Memory removed.');
    }),
    btn(p.favorite ? 'Unstar ♥' : 'Star ♡', () => {
      book.update((s) => updatePhoto(s, p.id, { favorite: !p.favorite }));
      redraw();
    }),
  );
}
$('stars').onchange = showGallery;
function resetForm() {
  editing = null;
  $('move-field').hidden = true;
  $('photo-form').reset();
  $('date').value = localToday();
  $('form-heading').textContent = 'Tuck in a photo';
  $('file').required = true;
  $('file-label').hidden = false;
  $('cancel-edit').hidden = true;
}
function editForm(p) {
  editing = p.id;
  options(
    $('destination'),
    data.albums.map((a) => [a.id, a.name]),
  );
  $('destination').value = p.album;
  $('move-field').hidden = false;
  $('form-heading').textContent = 'Edit memory';
  $('file').required = false;
  $('file-label').hidden = true;
  $('cancel-edit').hidden = false;
  for (const key of ['date', 'caption', 'alt']) $(key).value = p[key];
  $('caption').focus();
}
command('cancel-edit', resetForm);
let viewed = null;
function paintView(id) {
  const group = visible(),
    i = group.findIndex((p) => p.id === id);
  if (i < 0) return;
  const p = group[i];
  viewed = id;
  $('view-caption').textContent = p.caption;
  $('view-photo').src = p.image;
  $('view-photo').alt = p.alt || p.caption;
  $('view-date').textContent = `${prettyDay(p.date)} · ${i + 1} of ${group.length}`;
  $('previous').disabled = i === 0;
  $('next').disabled = i === group.length - 1;
}
function openView(id) {
  paintView(id);
  $('viewer').showModal();
}
function turn(d) {
  const group = visible(),
    i = group.findIndex((p) => p.id === viewed),
    next = group[i + d];
  if (next) paintView(next.id);
}
command('previous', () => turn(-1));
command('next', () => turn(1));
command('close-view', () => $('viewer').close());
$('viewer').onkeydown = (e) => {
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'ArrowRight') turn(1);
};
command('send', () => {
  download('pocket-album-parcel.json', parcel(book.read(), active));
  report('Single-album parcel prepared.');
});
let staged = null;
$('parcel-file').onchange = () =>
  attempt(async () => {
    staged = null;
    $('receive').disabled = true;
    $('parcel-info').textContent = '';
    const file = $('parcel-file').files[0];
    if (!file) return;
    const v = inspectParcel(await readJson(file, 7_000_000));
    if ($('parcel-file').files[0] !== file) return;
    staged = v;
    $('parcel-info').textContent = `${v.albums[0].name} · ${v.photos.length} memories`;
    $('receive').disabled = false;
  });
command('receive', () => {
  if (!staged) return;
  const updated = book.update((s) => receive(s, staged));
  active = updated.albums.at(-1).id;
  staged = null;
  $('parcel-file').value = '';
  $('parcel-info').textContent = '';
  $('receive').disabled = true;
  resetForm();
  redraw();
  report('Parcel unpacked as a new local album.');
});
backupPanel($('backup'), {
  space: 'pocket-album',
  book,
  validate: shelfData,
  max: 7_000_000,
  describe: (s) => `${s.albums.length} albums · ${s.photos.length} photos`,
  refresh: () => {
    resetForm();
    redraw();
  },
});
$('filter-date').onchange = showGallery;
command('clear-date', () => {
  $('filter-date').value = '';
  showGallery();
});
const day = fragmentValue(location.hash, 'day');
if (day)
  attempt(() => {
    dayNumber(day);
    $('all-albums').checked = true;
    $('filter-date').value = day;
    $('date').value = day;
  });
$('all-albums').onchange = showGallery;
