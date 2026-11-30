export async function run({ page, base, assert }) {
  // Offline provider contract test, not a claim that third-party audio streams are reachable.
  let sdkLoads = 0;
  await page.route('https://www.youtube.com/iframe_api', (r) => {
    sdkLoads++;
    return r.fulfill({
      contentType: 'text/javascript',
      body: `window.YT={Player:class{constructor(node,c){this.node=node;node.dataset.media=c.videoId;this.pos=0;this.on=false;queueMicrotask(()=>c.events.onReady({target:this}));}getCurrentTime(){return this.pos}getPlayerState(){return this.on?1:2}seekTo(s){this.pos=s;this.node.dataset.seek=s;if(s>=80)this.node.dataset.late="yes"}playVideo(){this.on=true;this.node.dataset.play='yes'}pauseVideo(){this.on=false;this.node.dataset.play='no'}destroy(){this.node.remove()}}};window.onYouTubeIframeAPIReady();`,
    });
  });
  await page.goto(base + '/mixtape/');
  await page.locator('#create').click();
  await page.locator('#song-url').fill('https://youtu.be/abcdefghijk');
  await page.getByRole('button', { name: 'Add to our mixtape' }).click();
  await page.locator('#current-title').filter({ hasText: 'YouTube song' }).waitFor();
  assert.equal(sdkLoads, 0);
  await page.locator('#enable-player').click();
  const media = page.frameLocator('#embed iframe').locator('[data-media="abcdefghijk"]');
  await media.waitFor({ state: 'attached' });
  await page.locator('#play').click();
  await page
    .frameLocator('#embed iframe')
    .locator('[data-play="yes"]')
    .waitFor({ state: 'attached' });
  await page.locator('#seek').fill('1:20');
  await page.locator('#seek-form button').click();
  await page
    .frameLocator('#embed iframe')
    .locator('[data-late="yes"]')
    .waitFor({ state: 'attached' });
  assert.equal(sdkLoads, 1);
  assert.notEqual(
    new URL(
      page
        .frames()
        .find((f) => f.url().endsWith('/mixtape_device.html'))
        .url(),
    ).origin,
    new URL(base).origin,
  );
  await page.locator('#disable-player').click();
  assert.equal(await page.locator('#embed iframe').count(), 0);
}
