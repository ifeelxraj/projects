// Offline responses matching the two official read-only APIs; never contact an account.
export const playlistId = 'p'.repeat(22),
  ytList = 'PL_only_our_songs';
export async function libraryProvider(endpoint, opts) {
  const u = new URL(endpoint);
  if (
    u.href === 'https://accounts.spotify.com/api/token' &&
    opts.body.get('code') === 'fictional-code'
  )
    return Response.json({
      access_token: 'fictional-access',
      refresh_token: 'not-used',
      expires_in: 3600,
    });
  if (
    u.origin === 'https://api.spotify.com' &&
    opts.headers.Authorization === 'Bearer fictional-access'
  ) {
    if (u.pathname === '/v1/me/playlists')
      return Response.json({
        items: [{ id: playlistId, name: 'Songs I saved for you' }],
        next: null,
      });
    if (u.pathname === `/v1/playlists/${playlistId}/items`) {
      if (+u.searchParams.get('offset') > 0)
        return Response.json({
          items: [{ item: { id: 'b'.repeat(22), name: 'Track Two', type: 'track' } }],
          next: null,
        });
      return Response.json({
        items: [
          { item: { id: 'a'.repeat(22), name: 'Side One', type: 'track' } },
          { item: { type: 'episode' } },
          { is_local: true, item: { type: 'track' } },
        ],
        next: 'https://never-follow.invalid/',
      });
    }
  }
  if (
    u.origin === 'https://www.googleapis.com' &&
    u.pathname === '/youtube/v3/playlistItems' &&
    u.searchParams.get('playlistId') === ytList &&
    opts.headers['X-Goog-Api-Key'] === 'fixture-key'
  ) {
    const item = (id, label) => ({
      snippet: { title: label, resourceId: { videoId: id } },
      status: { privacyStatus: 'unlisted' },
    });
    if (u.searchParams.get('pageToken') === 'second_page')
      return Response.json({ items: [item('lmnopqrstuv', 'Our late train')] });
    return Response.json({
      items: [
        item('abcdefghijk', 'Our first summer'),
        item('aaaaaaaaaaa', 'Private video'),
      ],
      nextPageToken: 'second_page',
    });
  }
  return new Response(null, { status: 403 });
}
