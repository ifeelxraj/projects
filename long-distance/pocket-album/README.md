# Pocket Album

A little shelf of photo keepsakes: one album for an anniversary, another for the days between visits. Start `npm start` in `long-distance/` (Node 22+) and open `/pocket-album/`. Photos stay in the browser unless you deliberately export a file.

## A pocket-sized anniversary album

Create an album, choose a photo, add its date and caption, then save. Local processing accepts JPEG/PNG/WebP up to 10 MB and re-encodes a smaller JPEG, not the original file. Source metadata is not copied. Include an image description for screen readers. Use **Edit** to move a picture; use **Earlier/Later** in album order, or sort by date. **View photo** opens a keyboard-friendly viewer. The anniversary calendar can open this shelf filtered to one date.

**Two ways to carry it:** a *parcel* contains only the open album; your partner previews the file and adds it as a new album. A *backup* includes every album and replaces the shelf only after review/confirmation. Neither file is encrypted. There is no public gallery, automatic cloud sync or silent photo upload. Anyone with the browser profile can view its contents. Keep originals and private backups elsewhere; the shelf allows about 3.2 million encoded image characters and the browser's quota may be lower.

See [image intake](pocket_album_image.mjs), [album rules](pocket_album_model.mjs) and [parcel format](pocket_album_parcel.mjs). Run `npm test` from the parent folder.
