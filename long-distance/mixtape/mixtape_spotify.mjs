export function spotifyControls(c, now = Date.now) {
  let pos = 0,
    stamp = now(),
    live = false;
  c.addListener('playback_update', (event) => {
    const d = event.data;
    pos = Math.max(0, (d.position || 0) / 1000);
    stamp = now();
    live = !d.isPaused && !d.isBuffering;
  });
  return {
    seconds: () => pos + (live ? (now() - stamp) / 1000 : 0),
    playing: () => live,
    play: () => c.play(),
    pause: () => c.pause(),
    seek: (s) => c.seek(s),
    destroy: () => c.destroy?.(),
  };
}
export function spotifyPlayer(api, node, id) {
  return new Promise((resolve, reject) => {
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      reject(new Error('Spotify player did not become ready.'));
    }, 15000);
    api.createController(
      node,
      { uri: 'spotify:track:' + id, width: '100%', height: 152 },
      (c) => {
        clearTimeout(timer);
        if (expired) {
          c.destroy?.();
          return;
        }
        resolve(spotifyControls(c));
      },
    );
  });
}
