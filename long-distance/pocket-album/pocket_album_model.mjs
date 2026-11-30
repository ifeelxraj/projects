import { records, identity, uniqueId } from '../shared/between_us_records.mjs';
import { bounded } from '../shared/between_us_dom.mjs';
import { dayNumber } from '../shared/between_us_dates.mjs';
import { jpegData } from './pocket_album_image.mjs';

export function album(v) {
  const name = bounded(v.name, 70, 'Album name');
  if (!name) throw new Error('Give this album a name.');
  return { id: identity(v.id), name };
}
export const empty = () => ({
  albums: [{ id: 'us', name: 'Our first album' }],
  photos: [],
});
export function albums(list) {
  const a = records(list, album, 24);
  if (!a.length) throw new Error('Keep at least one album.');
  return a;
}
export function addAlbum(data, name, id = uniqueId()) {
  return { ...data, albums: albums([...data.albums, { id, name }]) };
}

export function photo(v) {
  dayNumber(v.date);
  const caption = bounded(v.caption, 160, 'Caption');
  if (!caption) throw new Error('Give this memory a caption.');
  if (v.favorite !== undefined && typeof v.favorite !== 'boolean')
    throw new Error('Invalid favorite flag.');
  return {
    id: identity(v.id),
    favorite: v.favorite === true,
    album: identity(v.album),
    date: v.date,
    caption,
    alt: bounded(v.alt ?? '', 220, 'Image description'),
    image: jpegData(v.image),
  };
}
export function shelfData(v) {
  const a = albums(v.albums),
    p = records(v.photos, photo, 250),
    ids = new Set(a.map((e) => e.id));
  if (p.some((e) => !ids.has(e.album)))
    throw new Error('A photo refers to a missing album.');
  if (p.reduce((sum, e) => sum + e.image.length, 0) > 3_200_000)
    throw new Error('This pocket is full. Export a backup and remove some photos first.');
  return { albums: a, photos: p };
}
export function addPhoto(s, v) {
  return shelfData({ ...s, photos: [...s.photos, v] });
}

export function renameAlbum(s, id, name) {
  if (!s.albums.some((a) => a.id === id)) throw new Error('Album not found.');
  return { ...s, albums: albums(s.albums.map((a) => (a.id === id ? { id, name } : a))) };
}
export function removeAlbum(s, id) {
  if (s.albums.length === 1)
    throw new Error('Keep one album; use Erase to clear your shelf.');
  if (!s.albums.some((a) => a.id === id)) throw new Error('Album not found.');
  return shelfData({
    albums: s.albums.filter((a) => a.id !== id),
    photos: s.photos.filter((p) => p.album !== id),
  });
}

export function updatePhoto(s, id, edits) {
  const original = s.photos.find((p) => p.id === id);
  if (!original) throw new Error('Memory no longer on the shelf.');
  const value = photo({ ...original, ...edits, id: original.id, image: original.image });
  return shelfData({ ...s, photos: s.photos.map((p) => (p.id === id ? value : p)) });
}
export function removePhoto(s, id) {
  return { ...s, photos: s.photos.filter((p) => p.id !== id) };
}

export function gallery(
  s,
  id,
  { query = '', date = '', favorites = false, order = 'album' } = {},
) {
  const q = query.trim().toLocaleLowerCase();
  const photos = s.photos.filter(
    (p) =>
      (id === null || p.album === id) &&
      (!date || p.date === date) &&
      (!favorites || p.favorite) &&
      [p.caption, p.alt, p.date].join(' ').toLocaleLowerCase().includes(q),
  );
  if (order === 'newest' || order === 'oldest')
    photos.sort((a, b) =>
      order === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
  return photos;
}

export function movePhoto(s, id, by) {
  const p = s.photos.find((v) => v.id === id);
  if (!p || ![-1, 1].includes(by)) throw new Error('Invalid memory move.');
  const group = gallery(s, p.album),
    target = group[group.findIndex((v) => v.id === id) + by];
  if (!target) throw new Error('Already at the edge of this album.');
  const photos = [...s.photos],
    i = photos.indexOf(p),
    j = photos.indexOf(target);
  [photos[i], photos[j]] = [photos[j], photos[i]];
  return { ...s, photos };
}

export function storageUse(s) {
  const chars = s.photos.reduce((n, p) => n + p.image.length, 0);
  return {
    chars,
    limit: 3_200_000,
    percent: Math.min(100, Math.round((chars * 100) / 3_200_000)),
  };
}
