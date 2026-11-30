// Read only the playlist export the listener selected. Never upload the file,
// timestamps, account metadata, or unrelated playlists to the room service.
const maxFile = 2 * 1024 * 1024;
export async function playlistFile(file) {
  if (!file || file.size > maxFile)
    throw Error('Choose a playlist CSV or JSON under 2 MiB.');
  const data = (await file.text()).replace(/^\uFEFF/u, '');
  if (/\.csv$/i.test(file.name)) {
    // YouTube Takeout playlist item CSV: Video ID,Playlist Video Creation Timestamp.
    // Metadata-only CSVs do not contain item IDs. Never infer IDs from arbitrary cells.
    const lines = data.split(/\r?\n/),
      header = lines.findIndex((l) => /^"?Video ID"?(?:,|$)/i.test(l));
    if (header < 0)
      throw Error('Choose an individual YouTube playlist CSV with a Video ID column.');
    const links = [];
    for (const line of lines.slice(header + 1)) {
      const match = /^"?([\w-]{11})"?(?:,|$)/.exec(line);
      if (match) links.push('https://www.youtube.com/watch?v=' + match[1]);
    }
    if (links.length) return [{ name: 'YouTube playlist', links }];
  } else if (/\.json$/i.test(file.name)) {
    let d;
    try {
      d = JSON.parse(data);
    } catch {
      throw Error('Unreadable JSON. Choose a Spotify playlist export.');
    }
    if (Array.isArray(d?.playlists)) {
      const groups = [];
      for (const p of d.playlists) {
        if (!Array.isArray(p?.items)) continue;
        const links = [];
        for (const item of p.items) {
          const m = /^spotify:track:([a-zA-Z0-9]{22})$/.exec(item?.track?.trackUri || '');
          if (m) links.push('https://open.spotify.com/track/' + m[1]);
        }
        if (links.length)
          groups.push({
            name:
              typeof p.name === 'string' && p.name
                ? p.name.slice(0, 160)
                : 'Spotify playlist',
            links,
          });
      }
      if (groups.length) return groups;
    }
  }
  throw Error(
    'No supported songs found. Use a Spotify Playlist JSON, a YouTube playlist item CSV, or paste individual links.',
  );
}
