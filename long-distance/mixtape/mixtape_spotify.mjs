export function spotifyControls(c, now = () => performance.now()) {
  let pos = 0,
    stamp = now(),
    live = false,
    measured = false,
    duration = 0,
    buffering = false;
  c.addListener('playback_update', (event) => {
    const d = event.data;
    measured = Number.isFinite(d.position);
    if (measured) pos = Math.max(0, d.position / 1000);
    stamp = now();
    duration = d.duration / 1000 || 0;
    buffering = !!d.isBuffering;
    live = !d.isPaused && !buffering;
  });
  return {
    fresh: () => measured && (!live || now() - stamp < 3000),
    seconds: () => pos + (live ? (now() - stamp) / 1000 : 0),
    playing: () => live,
    duration: () => duration,
    buffering: () => buffering,
    ended: () => !live && duration > 0 && pos >= duration - 0.5,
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
