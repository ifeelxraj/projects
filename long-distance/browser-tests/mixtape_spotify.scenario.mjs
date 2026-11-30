export async function run({ page, base, assert }) {
  let loads = 0;
  await page.route('https://open.spotify.com/embed/iframe-api/v1', (r) => {
    loads++;
    return r.fulfill({
      contentType: 'text/javascript',
      // Model a provider that ignores play() rather than raising an autoplay error.
      body: `window.onSpotifyIframeApiReady({createController(node,config,ready){node.dataset.uri=config.uri;let listen=()=>{},pos=0,paused=true,allowed=false;const emit=()=>listen({data:{position:pos*1000,duration:30000,isPaused:paused}});document.addEventListener('click',e=>{if(e.isTrusted)allowed=true},true);ready({addListener(name,fn){listen=fn},play(){if(!allowed)return;paused=false;node.dataset.play='yes';emit()},pause(){paused=true;node.dataset.play='no';emit()},seek(s){pos=s;emit()},destroy(){node.remove()}});}});`,
    });
  });
  await page.goto(base + '/mixtape/');
  await page.locator('#create').click();
  await page.locator('#song-url').fill('https://open.spotify.com/track/' + 'a'.repeat(22));
  await page.getByRole('button', { name: 'Add to our mixtape' }).click();
  await page.locator('#current-title').filter({ hasText: 'Halfway Home' }).waitFor();
  assert.equal(loads, 0);
  await page.locator('#enable-player').click();
  const device = page.frameLocator('#embed iframe');
  await device.locator('[data-uri^="spotify:track:"]').waitFor({ state: 'attached' });
  await page.locator('#play').click();
  await page.locator('#player-tools[data-phase=blocked]').waitFor();
  await device.getByRole('button', { name: 'Hear on this device' }).click();
  await device.locator('[data-play="yes"]').waitFor({ state: 'attached' });
  await page.locator('#pause').click();
  await device.locator('[data-play="no"]').waitFor({ state: 'attached' });
  assert.equal(loads, 1);
}
