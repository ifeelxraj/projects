export function youtubeControls(p) {
  return {
    seconds: () => p.getCurrentTime() || 0,
    playing: () => p.getPlayerState() === 1,
    play: () => p.playVideo(),
    pause: () => p.pauseVideo(),
    seek: (s) => p.seekTo(s, true),
    destroy: () => p.destroy(),
  };
}
export function youtubePlayer(api, node, id, report = () => {}) {
  return new Promise((resolve, reject) => {
    let player,
      timer = setTimeout(() => {
        player?.destroy();
        reject(new Error('YouTube player did not become ready.'));
      }, 15000);
    player = new api.Player(node, {
      videoId: id,
      width: '100%',
      height: '220',
      playerVars: { playsinline: 1, controls: 0, origin: location.origin },
      events: {
        onReady: (e) => {
          clearTimeout(timer);
          resolve(youtubeControls(e.target));
        },
        onAutoplayBlocked: () =>
          report(
            'Your browser paused autoplay. Try Sync to room now or use the provider link.',
            true,
          ),
        onError: () => {
          clearTimeout(timer);
          const message = 'This video cannot be embedded here. Open it on YouTube instead.';
          report(message, true);
          reject(new Error(message));
        },
      },
    });
  });
}
