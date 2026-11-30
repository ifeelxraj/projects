const pending = new Map();
const providers = {
  youtube: {
    src: 'https://www.youtube.com/iframe_api',
    callback: 'onYouTubeIframeAPIReady',
  },
  spotify: {
    src: 'https://open.spotify.com/embed/iframe-api/v1',
    callback: 'onSpotifyIframeApiReady',
  },
};
export function providerApi(name) {
  if (pending.has(name)) return pending.get(name);
  if (!Object.hasOwn(providers, name)) throw new Error('Unknown provider.');
  if (name === 'youtube' && window.YT?.Player) return Promise.resolve(window.YT);
  const p = new Promise((resolve, reject) => {
    const { src, callback } = providers[name],
      script = document.createElement('script');
    let timer;
    let done = false;
    const failed = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      script.remove();
      delete window[callback];
      pending.delete(name);
      reject(new Error('Provider did not load. Use its external link or try again.'));
    };
    window[callback] = (api) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      delete window[callback];
      resolve(name === 'youtube' ? window.YT : api);
    };
    timer = setTimeout(failed, 15000);
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = src;
    script.onerror = failed;
    document.head.append(script);
  });
  pending.set(name, p);
  return p;
}
