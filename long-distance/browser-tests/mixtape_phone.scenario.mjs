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
    const { id, key } = JSON.parse(sessionStorage.getItem('mixtape.seat.v2')).seat;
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
  await guest.locator('#guest-name').fill('June');
  await guest.locator('#join').tap();
  await guest.locator('#waiting').waitFor();
  await host.getByRole('button', { name: 'Admit June' }).tap();
  await guest.locator('#room').waitFor();
  for (const [id, title] of [
    ['abcdefghijk', 'June, Side A'],
    ['lmnopqrstuv', 'The Walk Home'],
  ]) {
    await host.locator('#song-url').fill('https://music.youtube.com/watch?v=' + id);
    await host
      .locator('#song-hint')
      .filter({ hasText: 'Song title: ' + title })
      .waitFor();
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
  // A stale host watch plus asymmetric latency on the explicit read. The old Sync
  // never read the new seek and misused slow responses as clock observations.
  let started, held, release;
  const startedWatch = new Promise((r) => (started = r)),
    waiting = new Promise((r) => (held = r)),
    gate = new Promise((r) => (release = r));
  let clocks = 0,
    reads = 0;
  const path = '**/session';
  const delayed = async (route) => {
    const op = route.request().postDataJSON().op;
    if (op === 'clock') clocks++;
    if (op === 'watch') {
      started();
      const r = await route.fetch();
      held();
      await gate;
      return route.fulfill({ response: r });
    }
    if (op === 'read') {
      reads++;
      const r = await route.fetch();
      await new Promise((r) => setTimeout(r, 2400));
      return route.fulfill({ response: r });
    }
    return route.continue();
  };
  await host.route(path, delayed);
  // Wake any previous un-intercepted watch so the *subsequent* one is held.
  await guest.locator('#heart').tap();
  await guest.locator('#heartbeat').filter({ hasText: 'heart' }).waitFor();
  await startedWatch;
  await guest.locator('#scrub').evaluate((input) => {
    input.value = 8;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  });
  await waiting;
  await device(host)
    .locator('audio')
    .evaluate((a) => {
      a.currentTime += 1.3;
    });
  try {
    await host.locator('#resync').tap();
    await host.locator('#status').filter({ hasText: 'Fresh cue sent' }).waitFor();
    assert.ok(clocks >= 3 && reads >= 1);
  } finally {
    release();
  }
  await host.unroute(path, delayed);
  await Promise.all(
    [host, guest].map((p) => p.locator('#drift').filter({ hasText: 'ms' }).waitFor()),
  );
  const mediaTimes = () =>
    Promise.all(
      [host, guest].map((p) =>
        device(p)
          .locator('audio')
          .evaluate((a) => ({ at: a.currentTime, playing: !a.paused && !a.muted })),
      ),
    );
  const diffs = [];
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 280));
    const [h, g] = await mediaTimes();
    assert.ok(h.playing && g.playing);
    assert.ok(h.at >= 8 && g.at >= 8);
    diffs.push(Math.abs(h.at - g.at));
  }
  console.log(
    'Manual Sync · measured audio-position differences (ms): ' +
      diffs.map((x) => Math.round(x * 1000)).join(', '),
  );
  assert.ok(Math.max(...diffs) < 0.35);
  await host
    .locator('#sync-check')
    .filter({ hasText: /Host: playing, \d+ ms.*June: playing, \d+ ms/ })
    .waitFor();
  const beforeChat = await mediaTimes(),
    mediaBefore = await snapshot(guest);
  for (const p of [host, guest]) await p.locator('#view-chat').tap();
  await host.locator('#chat-text').fill('This chorus reminds me of you.');
  await host.locator('#send-chat').tap();
  await guest.locator('#messages').getByText('This chorus reminds me of you.').waitFor();
  await guest.locator('#chat-text').fill('<b>Right here with you</b>');
  await guest.locator('#send-chat').tap();
  await host
    .locator('#messages')
    .getByText('<b>Right here with you</b>', { exact: true })
    .waitFor();
  assert.equal(await host.locator('#messages b').count(), 0);
  for (const p of [host, guest]) await p.locator('#view-mix').tap();
  const afterChat = await mediaTimes();
  assert.ok(afterChat.every((v, i) => v.playing && v.at > beforeChat[i].at));
  assert.equal((await snapshot(host)).revision, mediaBefore.revision);
  assert.deepEqual([hostLoads, guestLoads], [1, 1]);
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
