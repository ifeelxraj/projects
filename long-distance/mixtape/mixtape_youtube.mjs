export function youtubeControls(p) {
  return {
    fresh: () => Number.isFinite(p.getCurrentTime()),
    seconds: () => p.getCurrentTime() || 0,
    playing: () => p.getPlayerState() === 1,
    duration: () => p.getDuration?.(),
    buffering: () => p.getPlayerState() === 3,
    ended: () => p.getPlayerState() === 0,
    muted: () => p.isMuted?.(),
    unmute: () => p.unMute?.(),
    play: () => p.playVideo(),
    pause: () => p.pauseVideo(),
    seek: (s) => p.seekTo(s, true),
    destroy: () => p.destroy(),
  };
}
export function youtubePlayer(api, node, id, { onBlocked, onError } = {}) {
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
      playerVars: { playsinline: 1, controls: 1, origin: location.origin },
      events: {
        onReady: (e) => {
          clearTimeout(timer);
          resolve(youtubeControls(e.target));
        },
        onAutoplayBlocked: () => onBlocked?.(),
        onError: () => {
          clearTimeout(timer);
          const message = 'This video cannot be embedded here. Open it on YouTube instead.';
          onError?.(message);
          reject(new Error(message));
        },
      },
    });
  });
}
