import { fakeYouTube } from './mixtape_providers.fixture.mjs';
// Reproduce a preview that consumes Authorization and doesn't forward custom headers.
async function previewRequests(page, base, beforeForward = () => {}) {
  await page.route(
    (url) => url.origin === base && url.pathname.startsWith('/api/rooms'),
    async (route) => {
      const req = route.request();
      await beforeForward(req);
      const headers = { ...req.headers(), authorization: 'Bearer preview-gateway' };
      delete headers['x-listener'];
      await route.fallback({ headers });
    },
  );
}

export async function run({ page, newContext, base, assert }) {
  let allowPrivateRequests;
  const entered = new Promise((resolve) => (allowPrivateRequests = resolve));
  await previewRequests(page, base, (req) => {
    // The create response alone has everything needed to show the room. Delay
    // later requests so a future duplicate authenticated read can't hide here.
    if (new URL(req.url()).pathname !== '/api/rooms') return entered;
  });
  // An embedded preview may not grant access to the system clipboard or history bar.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    history.replaceState = () => {
      throw new DOMException('Embedded preview', 'SecurityError');
    };
  });
  await page.setContent(
    `<iframe title="Preview" width="900" height="640" sandbox="allow-scripts allow-same-origin" src="${base}/mixtape/index.html?view=embedded"></iframe>`,
  );
  const host = page.frameLocator('iframe');
  try {
    await host.getByRole('button', { name: 'Create our room' }).click();
    await host.locator('#room').waitFor();
    await host
      .locator('#status')
      .filter({ hasText: 'Your listening room is ready.' })
      .waitFor();
  } finally {
    allowPrivateRequests();
  }
  await host.getByRole('button', { name: 'Copy invitation' }).click();
  await host.locator('#room-link').waitFor();
  const invitation = await host.locator('#room-link').inputValue();
  assert.ok(invitation.startsWith(base + '/mixtape/#room='));

  const partner = await (await newContext()).newPage();
  await previewRequests(partner, base);
  await fakeYouTube(partner);
  const bad = invitation.slice(0, -1) + (invitation.endsWith('A') ? 'B' : 'A');
  await partner.goto(base + '/mixtape/');
  await partner.locator('#guest-name').fill('June');
  await partner.locator('#join-link').fill(bad);
  await partner.getByRole('button', { name: 'Ask to join' }).click();
  await partner.locator('#status').filter({ hasText: 'Ask for a fresh link' }).waitFor();
  assert.ok(await partner.locator('#room').isHidden());

  await partner.goto(invitation); // Same tab, same path, new invitation fragment.
  await partner
    .locator('#status')
    .filter({ hasText: 'Someone saved you a seat' })
    .waitFor();
  assert.ok((await partner.locator('#join-link').inputValue()) === invitation);
  await partner.getByRole('button', { name: 'Ask to join' }).click();
  await partner.locator('#waiting').waitFor();
  assert.ok(await partner.locator('#room').isHidden());
  await partner.reload();
  await partner.locator('#waiting').waitFor();
  await host.getByRole('button', { name: 'Admit June' }).click();
  await partner.locator('#presence').filter({ hasText: 'Admitted guest' }).waitFor();
  await host.locator('#song-url').fill('https://youtu.be/abcdefghijk');
  await host.locator('#song-label').fill('Across the miles');
  await host.getByRole('button', { name: 'Add to our mixtape' }).click();
  await partner.locator('#current-title').filter({ hasText: 'Across the miles' }).waitFor();
  await partner.reload();
  await partner.locator('#room').waitFor();
  await partner.locator('#play').click();
  await host.locator('#pause:enabled').waitFor();
  assert.ok(await partner.locator('#play').isDisabled());
  assert.ok(await partner.locator('#end-room').isHidden());
  await partner.locator('#leave').click();
  await partner.locator('#lobby').waitFor();
  await partner.locator('#join-link').fill(invitation);
  await partner.locator('#guest-name').fill('June again');
  await partner.locator('#join-link').press('Enter');
  await host.getByRole('button', { name: 'Decline June again' }).click();
  await partner.locator('#status').filter({ hasText: 'declined' }).waitFor();
  await partner.locator('#join-link').fill(invitation);
  await partner.locator('#guest-name').fill('June');
  await partner.locator('#join-link').press('Enter');
  await host.getByRole('button', { name: 'Admit June', exact: true }).click();
  await partner.locator('#room').waitFor();
  await host.locator('#end-room').click();
  await host.locator('#confirm-end').click();
  await host.locator('#lobby').waitFor();
  await partner
    .locator('#status')
    .filter({ hasText: 'This seat is no longer available' })
    .waitFor();
  assert.ok(await partner.locator('#room').isHidden());
  await partner.locator('#join-link').fill(invitation);
  await partner.getByRole('button', { name: 'Ask to join' }).click();
  await partner.locator('#status').filter({ hasText: 'Ask for a fresh link' }).waitFor();
  assert.ok(await partner.locator('#create').isEnabled());
}
