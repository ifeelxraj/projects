export async function run({ page, base, assert }) {
  let loads = 0;
  await page.route('https://open.spotify.com/embed/iframe-api/v1', (r) => {
    loads++;
    return r.fulfill({
      contentType: 'text/javascript',
      body: `window.onSpotifyIframeApiReady({createController(node,config,ready){node.dataset.uri=config.uri;let listen=()=>{},pos=0,paused=true;const emit=()=>listen({data:{position:pos*1000,isPaused:paused}});ready({addListener(name,fn){listen=fn},play(){paused=false;node.dataset.play='yes';emit()},pause(){paused=true;node.dataset.play='no';emit()},seek(s){pos=s;emit()},destroy(){node.remove()}});}});`,
    });
  });
  await page.goto(base + '/mixtape/');
  await page.locator('#create').click();
  await page.locator('#song-url').fill('https://open.spotify.com/track/' + 'a'.repeat(22));
  await page.getByRole('button', { name: 'Add to our mixtape' }).click();
  await page.locator('#current-title').filter({ hasText: 'Spotify track' }).waitFor();
  assert.equal(loads, 0);
  await page.locator('#enable-player').click();
  const device = page.frameLocator('#embed iframe');
  await device.locator('[data-uri^="spotify:track:"]').waitFor({ state: 'attached' });
  await page.locator('#play').click();
  await device.locator('[data-play="yes"]').waitFor({ state: 'attached' });
  await page.locator('#pause').click();
  await device.locator('[data-play="no"]').waitFor({ state: 'attached' });
  assert.equal(loads, 1);
}
