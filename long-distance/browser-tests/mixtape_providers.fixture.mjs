// Stand-ins for the documented iframe SDK methods; CI never contacts a provider.
export const youtubeSDK = 'https://www.youtube.com/iframe_api';
export async function fakeYouTube(page, loaded = () => {}) {
  await page.route(youtubeSDK, (r) => {
    loaded();
    return r.fulfill({
      contentType: 'text/javascript',
      body: `window.YT={Player:class{
      constructor(node,c){this.node=node;node.dataset.media=c.videoId;this.pos=0;this.on=false;queueMicrotask(()=>c.events.onReady({target:this}));}
      getCurrentTime(){return this.pos}getPlayerState(){return this.on?1:2}
      seekTo(s){this.pos=s;this.node.dataset.seek=s;if(s>=80)this.node.dataset.late="yes"}
      playVideo(){this.on=true;this.node.dataset.play='yes'}pauseVideo(){this.on=false;this.node.dataset.play='no'}destroy(){this.node.remove()}
    }};window.onYouTubeIframeAPIReady();`,
    });
  });
}

export async function fictionalMetadata(endpoint) {
  const url = new URL(endpoint.searchParams.get('url'));
  if (url.hostname === 'open.spotify.com') return Response.json({ title: 'Halfway Home' });
  if (url.searchParams.get('v') === 'abcdefghijk')
    return Response.json({ title: 'June, Side A' });
  if (url.searchParams.get('v') === 'lmnopqrstuv')
    return Response.json({ title: 'The Walk Home' });
  return new Response(null, { status: 404 });
}
