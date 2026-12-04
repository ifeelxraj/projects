# Between Us · optional browser verification

The apps and Node tests need **no npm install**. This separate, development-only package drives Chrome to check the actual pages. It starts loopback servers on two ephemeral ports: one for the apps and one for the isolated media device. It creates fresh temporary browser contexts and closes them after each scenario.

```sh
# From long-distance/browser-tests/ with Node 22+ and a compatible Chrome/Chromium installed:
npm ci --ignore-scripts
CHROME_PATH=/absolute/path/to/chrome npm test
```

`CHROME_PATH` is your local browser executable, not an account token. Alternatively install the driver's matching browser with `npx playwright-core install chromium` and omit the variable. Linux needs that browser's normal runtime libraries (including NSS). CI uses the Chrome shipped on Ubuntu 24.04 hosted runners.

The Mixtape room scenario creates a room in an embedded preview without clipboard access, history updates or native form submissions, copies its private link, and joins from a **separate browser context**. It replaces the Authorization header like a gateway, checks named admission, decline, leaving, same-tab refresh, host-only close and edits in both directions. Incorrect and closed invitations do not open a room.

The phone playback scenario uses two separate touch-enabled contexts and an isolated SDK fixture backed by a generated PCM tone in real browser audio elements. It tests a playing guest, a host blocked until a trusted tap inside its player, unchanged room time on recovery, title previews before Add, scrubbing and track changes. It holds a stale watch and delays one host read response by 2.4 seconds; after a manual Sync it samples both advancing audio elements three times and requires their positions to differ by less than 350 ms in this controlled fixture. It exchanges chat messages while both keep playing, without reloading either SDK. The browser suite injects metadata replies; it does not use a live oEmbed service.

The library scenario exercises YouTube pagination, Spotify consent in a second browser tab, per-seat playlist preview/commit, local export preview, and an out-of-order paste-title reply. The simulated OAuth code and provider responses are fixtures, not real accounts.

The four partner-postcard scenarios use independent browser contexts and deliberately turn off clipboard access. They solve a constellation using only keyboard controls, complete a three-stop walk on two stamp cards, intersect the visible café shortlists and send an hours pattern that becomes a single accepted calendar call. The mobile check also follows the four field-guide links with JavaScript disabled; the welcome pages remain readable, not falsely playable.

The [Halfway Home scenario](halfway_home.scenario.mjs) selects the Summit line by spoken code, uses keyboard signals and undo, and sends a partially solved ticket to a separate 320-pixel phone viewport. It completes the long route, rejects a malformed return ticket without replacing the board and proves that a passport stamp did not cross devices. Run it alone with `npm test -- halfway_home.scenario.mjs`.

Files ending in `.scenario.mjs` are discovered automatically. To run a focused handoff through the same two-origin harness, pass its actual filename, e.g. `npm test -- lantern_relay.scenario.mjs`. Unknown names fail instead of silently running zero checks. The matching project name identifies the feature. Tests use fictional inputs, temporary downloads and generated color swatches, not real journal entries or photos. Provider scripts are offline doubles; unexpected outside traffic fails the check. This validates controls, **not** the availability of a particular video, Spotify account, track or region.

The [Second Line handoff](second_line_handoff.scenario.mjs) takes actual plan and reply downloads between separate browser contexts, changes only a display clock, reopens the original and rejects a mismatched reply. Its [phone rehearsal](second_line_practice.scenario.mjs) exercises a skipped and a repeated hour, rehearses a security decision with the keyboard, checks the fictional-only Hinglish brief and explicitly reviews a local recommendation before applying it. No provider requests, AI chats or real incidents take place. Run both with `npm test -- second_line_handoff.scenario.mjs second_line_practice.scenario.mjs`.
