import test from 'node:test';
import assert from 'node:assert/strict';
import { empty, addAlbum, albums } from '../pocket-album/pocket_album_model.mjs';
import { jpegData } from '../pocket-album/pocket_album_image.mjs';
import { photo, shelfData, addPhoto } from '../pocket-album/pocket_album_model.mjs';
import { fit } from '../pocket-album/pocket_album_image.mjs';
import { rasterFile } from '../pocket-album/pocket_album_image.mjs';
import { renameAlbum, removeAlbum } from '../pocket-album/pocket_album_model.mjs';
import { updatePhoto, removePhoto } from '../pocket-album/pocket_album_model.mjs';
import { gallery } from '../pocket-album/pocket_album_model.mjs';
import { movePhoto } from '../pocket-album/pocket_album_model.mjs';
import { parcel, inspectParcel, receive } from '../pocket-album/pocket_album_parcel.mjs';
import { storageUse } from '../pocket-album/pocket_album_model.mjs';

test('a new photo shelf starts with one album and never accepts blank or duplicate identities', () => {
  const s = empty(),
    v = addAlbum(s, ' Our first visit ', 'visit');
  assert.equal(v.albums[1].name, 'Our first visit');
  assert.equal(s.albums.length, 1);
  assert.throws(() => addAlbum(s, ' ', 'b'));
  assert.throws(() => addAlbum(s, 'Copy', 'us'));
  assert.throws(() => albums([]));
});

const photoData =
  'data:image/jpeg;base64,' +
  Buffer.from([255, 216, 255, 224, 0, 0, 255, 217]).toString('base64');
test('album image fields allow only bounded inline JPEGs, not scriptable or remote sources', () => {
  assert.equal(jpegData(photoData), photoData);
  for (const v of [
    'https://example.org/img.jpg',
    'data:image/svg+xml;base64,ABC',
    'data:image/jpeg;base64,/9j/AAAA',
    'x'.repeat(300000),
  ])
    assert.throws(() => jpegData(v));
});
const pic = (id = 'a', album = 'us') => ({
  id,
  album,
  date: '2026-11-01',
  caption: ' A fictional sunset ',
  image: photoData,
});
test('each memory belongs to an existing album and has a dated caption', () => {
  assert.equal(addPhoto(empty(), pic()).photos[0].caption, 'A fictional sunset');
  assert.throws(() => addPhoto(empty(), pic('a', 'no-album')));
  assert.throws(() => photo({ ...pic(), caption: ' ' }));
  assert.throws(() => shelfData({ albums: empty().albums, photos: [pic(), pic()] }));
});
test('photo fitting preserves proportions, does not upscale and bounds decoded area', () => {
  assert.deepEqual(fit(2000, 1000), [960, 480]);
  assert.deepEqual(fit(1, 1900), [1, 960]);
  assert.deepEqual(fit(120, 80), [120, 80]);
  assert.throws(() => fit(30000, 30000));
});
test('image intake checks actual file signatures rather than trusting an extension', async () => {
  await assert.rejects(
    rasterFile(new Blob(['<svg></svg>'], { type: 'image/jpeg' })),
    /actual/,
  );
  const png = new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)]);
  assert.equal(await rasterFile(png), png);
});
test('renaming preserves attachments; deleting an album removes only its contained pictures', () => {
  let s = addAlbum(empty(), 'Visit', 'v');
  s = addPhoto(addPhoto(s, pic()), pic('b', 'v'));
  const n = renameAlbum(s, 'v', 'Visits');
  assert.equal(n.photos.length, 2);
  const rem = removeAlbum(n, 'v');
  assert.deepEqual(
    rem.photos.map((p) => p.id),
    ['a'],
  );
  assert.throws(() => removeAlbum(rem, 'us'));
});
test('editing a caption or moving a memory cannot replace its image or identity', () => {
  let s = addPhoto(addAlbum(empty(), 'Visit', 'v'), pic());
  s = updatePhoto(s, 'a', { album: 'v', caption: 'new', image: 'ignored', id: 'other' });
  assert.equal(s.photos[0].image, photoData);
  assert.equal(s.photos[0].id, 'a');
  assert.equal(s.photos[0].album, 'v');
  assert.throws(() => updatePhoto(s, 'a', { album: 'missing' }));
  assert.deepEqual(removePhoto(s, 'a').photos, []);
});
test('a favorites view can combine date, album and searchable image descriptions', () => {
  const s = addPhoto(
    addPhoto(empty(), { ...pic(), favorite: true, alt: 'Blue window' }),
    pic('b'),
  );
  assert.deepEqual(
    gallery(s, 'us', { query: 'blue', date: '2026-11-01', favorites: true }).map(
      (p) => p.id,
    ),
    ['a'],
  );
  assert.throws(() => photo({ ...pic(), favorite: 'false' }));
});
test('manual album reorder skips unrelated albums and respects both edges', () => {
  let s = addAlbum(empty(), 'Two', 'v');
  for (const p of [pic('a'), pic('other', 'v'), pic('b')]) s = addPhoto(s, p);
  assert.deepEqual(
    movePhoto(s, 'a', 1).photos.map((p) => p.id),
    ['b', 'other', 'a'],
  );
  assert.throws(() => movePhoto(s, 'a', -1));
});
test('a partner parcel transfers just the chosen album and merges as new identities', () => {
  const s = addPhoto(addPhoto(addAlbum(empty(), 'Other', 'v'), pic()), pic('b', 'v')),
    box = parcel(s, 'v');
  assert.equal(box.photos.length, 1);
  assert.ok(!('id' in box.photos[0]));
  let n = 0;
  const saved = receive(empty(), inspectParcel(box), () => String(++n));
  assert.equal(saved.albums.length, 2);
  assert.equal(saved.photos[0].album, '1');
  assert.throws(() => inspectParcel({ version: 1 }));
});
test('photo budget is based on encoded images rather than the number of albums', () => {
  assert.equal(storageUse(empty()).chars, 0);
  assert.equal(storageUse(addPhoto(empty(), pic())).chars, photoData.length);
});
test('a milestone-date lens finds matching memories across album boundaries', () => {
  const s = addPhoto(addPhoto(addAlbum(empty(), 'Visit', 'v'), pic()), pic('b', 'v'));
  assert.equal(gallery(s, null, { date: '2026-11-01' }).length, 2);
  assert.equal(gallery(s, 'us', { date: '2026-11-01' }).length, 1);
});
