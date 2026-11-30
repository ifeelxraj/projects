import { ytList } from './mixtape_library.fixture.mjs';
export async function run({ page, context, newContext, base, assert }) {
  // An explicit offline authorization stand-in in a *second* top-level tab.
  await context.route('https://accounts.spotify.com/authorize?**', (route) => {
    const p = new URL(route.request().url()).searchParams,
      u = new URL(p.get('redirect_uri'));
    assert.equal(u.origin, base);
    u.search = new URLSearchParams({ code: 'fictional-code', state: p.get('state') });
    return route.fulfill({ status: 302, headers: { location: u.href } });
  });
  await page.goto(base + '/mixtape/');
  await page.locator('#host-name').fill('Sky');
  await page.locator('#guest-limit').fill('2');
  await page.locator('#create').click();
  await page.locator('#presence').filter({ hasText: '0 of 2' }).waitFor();
  const g = await (await newContext()).newPage();
  await g.goto(page.url());
  await g.locator('#guest-name').fill('June');
  await g.locator('#join').click();
  await page.getByRole('button', { name: 'Admit June' }).click();
  await g.locator('#room').waitFor();
  // Restore the host privilege on refresh without ever putting its key in the invitation.
  await page.reload();
  await page.locator('#presence').filter({ hasText: 'Sky · Hosting' }).waitFor();
  await page.locator('#library > summary').click();
  await page.locator('#playlist-url').fill('https://youtube.com/playlist?list=' + ytList);
  await page.locator('#preview-list').click();
  await page.locator('#draft-songs').getByText('Our late train').waitFor();
  assert.equal(await g.locator('#queue .list-row').count(), 0);
  await page.locator('#import-songs').click();
  await g.locator('#queue').getByText('2. Our late train').waitFor();
  await page.locator('#connect-spotify').click();
  const opened = context.waitForEvent('page');
  await page.locator('#authorize').click();
  const tab = await opened;
  await tab.waitForURL('**/spotify-return.html#connected');
  await tab.close();
  await page.locator('#list-playlists').click();
  await page.getByRole('button', { name: 'Songs I saved for you' }).click();
  assert.ok(!(await g.locator('body').innerText()).includes('Songs I saved for you'));
  await page.locator('#preview-list').click();
  await page.locator('#draft-songs').getByText('Side One').waitFor();
  await page.locator('#import-songs').click();
  await g.locator('#queue').getByText('4. Track Two').waitFor();
  await page.locator('#disconnect-spotify').click();
  await page.locator('#library-note').filter({ hasText: 'disconnected' }).waitFor();
  // No account/key path: only the selected song links, not the file, go to our server.
  await g.locator('#library > summary').click();
  await g.getByText('No provider setup?', { exact: false }).click();
  await g.locator('#playlist-file').setInputFiles({
    name: 'our-music.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Video ID,Playlist Video Creation Timestamp\nabcdefghijk,private-file-timestamp',
    ),
  });
  const sent = g.waitForRequest(
    (r) => r.url().endsWith('/session') && r.postDataJSON()?.cmd === 'links',
  );
  await g.locator('#preview-file').click();
  assert.ok(!(await sent).postData().includes('private-file-timestamp'));
  await g.locator('#draft-songs').getByText('June, Side A').waitFor();
  await g.locator('#import-songs').click();
  await page.locator('#queue').getByText('5. June, Side A').waitFor();
  assert.equal(await page.locator('#embed iframe').count(), 0);
  // Out-of-order title responses must not replace the preview for a newer paste.
  let release, held;
  const gate = new Promise((r) => (release = r)),
    first = new Promise((r) => (held = r));
  const delayed = async (route) => {
    const m = route.request().postDataJSON();
    if (m.op === 'title' && m.url.includes('abcdefghijk')) {
      const r = await route.fetch();
      held();
      await gate;
      return route.fulfill({ response: r });
    }
    return route.continue();
  };
  await page.route('**/session', delayed);
  await page.locator('#song-url').fill('https://youtu.be/abcdefghijk');
  await first;
  await page.locator('#song-url').fill('https://youtu.be/lmnopqrstuv');
  await page
    .locator('#song-hint')
    .filter({ hasText: 'Song title: The Walk Home' })
    .waitFor();
  const old = page.waitForResponse(
    (r) =>
      r.url().endsWith('/session') &&
      r.request().postDataJSON()?.op === 'title' &&
      r.request().postDataJSON()?.url.includes('abcdefghijk'),
  );
  release();
  await old;
  await page.unroute('**/session', delayed);
  assert.match(await page.locator('#song-hint').innerText(), /The Walk Home/);
  await page.locator('#add-song').click();
  await g.locator('#queue').getByText('6. The Walk Home').waitFor();
}
