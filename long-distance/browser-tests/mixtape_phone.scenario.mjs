import { youtubeSDK } from './mixtape_providers.fixture.mjs';

// A short, quiet synthetic PCM tone, not a recording or a provider stream. The
// iframe adapter below drives a real HTMLAudioElement, including its play promise.
function tone() {
  const rate = 8000,
    frames = rate * 32,
    b = Buffer.alloc(44 + frames * 2);
  b.write('RIFF');
  b.writeUInt32LE(b.length - 8, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++)
    b.writeInt16LE(Math.round(500 * Math.sin((i * 2 * Math.PI * 220) / rate)), 44 + i * 2);
  return b.toString('base64');
}
async function mediaProvider(page, wav, loaded) {
  await page.route(youtubeSDK, (r) => {
    loaded();
    return r.fulfill({
      contentType: 'text/javascript',
      body: `let granted=false,insideTap=false;
      document.addEventListener('click',e=>{insideTap=e.isTrusted && navigator.userActivation.isActive},true);
      document.addEventListener('click',()=>{insideTap=false});
      window.YT={Player:class {
        constructor(node,cfg){if(cfg.playerVars.controls!==1)throw Error('Native controls must remain accessible.');this.node=node;this.events=cfg.events;
          const a=this.audio=document.createElement('audio');a.controls=true;a.preload='auto';a.src='data:audio/wav;base64,${wav}';node.append(a);
          a.addEventListener('loadedmetadata',()=>this.events.onReady({target:this}),{once:true});
          a.onseeked=()=>{if(a.currentTime>12&&a.currentTime<25)a.dataset.jumped='yes'};let previous=0;a.ontimeupdate=()=>{if(!a.paused && a.currentTime>previous && !a.muted)a.dataset.advancing='yes';previous=a.currentTime;};}
        getCurrentTime(){return this.audio.currentTime}getDuration(){return this.audio.duration}getPlayerState(){return this.audio.ended?0:this.audio.paused?2:1}
        seekTo(s){this.audio.currentTime=s}isMuted(){return this.audio.muted}unMute(){this.audio.muted=false}
        playVideo(){if(!granted && !insideTap){this.events.onAutoplayBlocked();return;}granted=true;return this.audio.play()}
        pauseVideo(){this.audio.pause()}destroy(){this.audio.pause();this.node.remove()}
      }};window.onYouTubeIframeAPIReady();`,
    });
  });
}
async function snapshot(page) {
  // Only return the public room snapshot; never log the invitation.
  return page.evaluate(async () => {
    const [id, key] = new URLSearchParams(location.hash.slice(1)).get('room').split('.');
    const r = await fetch(`/api/rooms/${id}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'read', key }),
    });
    return r.json();
  });
}
export async function run({ newContext, base, assert }) {
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const host = await (await newContext(phone)).newPage(),
    guest = await (await newContext(phone)).newPage(),
    wav = tone();
  let hostLoads = 0,
    guestLoads = 0;
  await mediaProvider(host, wav, () => hostLoads++);
  await mediaProvider(guest, wav, () => guestLoads++);
  await host.goto(base + '/mixtape/');
  await host.locator('#create').tap();
  await host.locator('#room').waitFor();
  await guest.goto(host.url());
  await guest.locator('#join').tap();
  await guest.locator('#room').waitFor();
  for (const [id, title] of [
    ['abcdefghijk', 'June, Side A'],
    ['lmnopqrstuv', 'The Walk Home'],
  ]) {
    await host.locator('#song-url').fill('https://music.youtube.com/watch?v=' + id);
    await host.locator('#song-hint').filter({ hasText: 'YouTube link ready' }).waitFor();
    await host.locator('#add-song').tap();
    await guest.locator('#queue').getByText(new RegExp(title)).first().waitFor();
  }
  assert.deepEqual([hostLoads, guestLoads], [0, 0]);
  await host.locator('#play').tap(); // Explicitly enables this host, not its partner.
  await guest.locator('#room-state').filter({ hasText: 'Room playing' }).waitFor();
  assert.equal(guestLoads, 0);
  assert.equal(await guest.locator('#embed iframe').count(), 0);
  await guest.locator('#enable-player').tap();
  const device = (p) => p.frameLocator('#embed iframe');
  await guest.locator('#player-tools[data-phase=blocked]').waitFor();
  await device(guest).locator('#hear-here').tap();
  await device(guest).locator('audio[data-advancing=yes]').waitFor();
  await host.locator('#player-tools[data-phase=blocked]').waitFor();
  // Reproduce the bug: room & guest really playing, host still silent. This tap
  // must reach play() in the media document synchronously, not via a room edit.
  assert.ok(
    await device(host)
      .locator('audio')
      .evaluate((a) => a.paused),
  );
  const before = await snapshot(guest);
  await device(host).locator('#hear-here').tap();
  await host.locator('#player-tools[data-phase=playing]').waitFor();
  await device(host).locator('audio[data-advancing=yes]').waitFor();
  const after = await snapshot(guest);
  assert.equal(before.revision, after.revision);
  assert.deepEqual(before.state.timeline, after.state.timeline);
  const [a, b] = await Promise.all(
    [host, guest].map((p) =>
      device(p)
        .locator('audio')
        .evaluate((a) => ({ at: a.currentTime, playing: !a.paused && !a.muted })),
    ),
  );
  assert.ok(a.playing && b.playing);
  assert.ok(Math.abs(a.at - b.at) < 2.5);
  const slider = host.locator('#scrub');
  await slider.waitFor();
  const width = (await slider.boundingBox()).width;
  const [response] = await Promise.all([
    host.waitForResponse(
      (r) =>
        r.url().endsWith('/session') && r.request().postDataJSON()?.action?.kind === 'seek',
    ),
    slider.tap({ position: { x: Math.floor(width * 0.6), y: 15 } }),
  ]);
  assert.equal(response.status(), 200);
  const sought = await response.json();
  assert.ok(sought.state.timeline.seconds > 12 && sought.state.timeline.seconds < 25);
  await device(guest).locator('audio[data-jumped=yes]').waitFor();
  await guest.locator('#next').tap();
  await host.locator('#current-title').filter({ hasText: 'The Walk Home' }).waitFor();
  assert.ok((await snapshot(host)).state.timeline.playing);
  assert.ok(await host.locator('#next').isDisabled());
  await host.locator('#pause').tap();
  await guest.locator('#room-state').filter({ hasText: 'Room paused' }).waitFor();
  await guest.locator('#player-tools[data-phase=ready]').waitFor();
  assert.ok(
    await device(guest)
      .locator('audio')
      .evaluate((a) => a.paused),
  );
  await guest.locator('#previous').tap();
  await host.locator('#current-title').filter({ hasText: 'June, Side A' }).waitFor();
  assert.ok(!(await snapshot(host)).state.timeline.playing);
  assert.ok(await host.locator('#previous').isDisabled());
  assert.ok(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await host.locator('#disable-player').tap();
  assert.equal(await host.locator('#embed iframe').count(), 0);
  await guest.locator('#disable-player').tap();
  await host.locator('#song-url').fill('https://youtu.be/zzzzzzzzzzz');
  await host.locator('#add-song').tap();
  await guest.locator('#queue').getByRole('button', { name: '3. YouTube song' }).tap();
  await host.locator('#new-title').fill('Our own name');
  await host.getByRole('button', { name: 'Save song name' }).tap();
  await guest.locator('#current-title').filter({ hasText: 'Our own name' }).waitFor();
  assert.deepEqual([hostLoads, guestLoads], [1, 1]);
}
