import { album, photo, addAlbum, shelfData } from './pocket_album_model.mjs';
import { uniqueId } from '../shared/between_us_records.mjs';

export function parcel(s, id) {
  const a = s.albums.find((a) => a.id === id);
  if (!a) throw new Error('Choose an album.');
  return {
    format: 'between-us-album',
    version: 1,
    name: a.name,
    photos: s.photos.filter((p) => p.album === id).map(({ id, album, ...p }) => p),
  };
}
export function inspectParcel(v) {
  if (v?.format !== 'between-us-album' || v.version !== 1)
    throw new Error('Not a pocket album parcel.');
  const a = album({ id: 'preview', name: v.name });
  if (!Array.isArray(v.photos) || v.photos.length > 250)
    throw new Error('Too many memories.');
  return shelfData({
    albums: [a],
    photos: v.photos.map((p, i) => photo({ ...p, id: 'p' + i, album: a.id })),
  });
}
export function receive(s, preview, id = uniqueId) {
  const a = id(),
    added = addAlbum(s, preview.albums[0].name, a);
  return shelfData({
    ...added,
    photos: [...added.photos, ...preview.photos.map((p) => ({ ...p, id: id(), album: a }))],
  });
}
