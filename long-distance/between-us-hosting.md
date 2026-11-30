# Hosting Between Us for two real devices

GitHub stores the source; it does not run the Node room service. Static hosting alone cannot synchronize Mixtape. For a first try, open two tabs on the same running server. For partners in different places, run one instance behind HTTPS at the root of one reachable host.

## Operator checklist

- Use Node 22+ and run `npm start` in `long-distance/`. `PORT` defaults to `3000`; the app binds to `0.0.0.0`. Route both `/api/` and the public space paths to this service. `/api/health` returns JSON. Do not expose the repository itself as a static directory.
- Keep room state on **one process**: there is no database, cross-worker coordination or restart recovery. The room limit, idle expiry and maximum lifetime bound retention. Room creation is rate-limited by the connection address (a shared reverse proxy may share that allowance).
- Forward JSON POSTs to `/api/rooms` (create) and `/api/rooms/:id/session` (read, edit, close). The room key is in the session request body; the browser does not need cookies or a forwarded Authorization header to prove room access. The original bearer-protected `/api/rooms/:id` is still supported for direct clients.
- Terminate HTTPS at your host or reverse proxy. Do not log request bodies, authorization headers or invitation fragments. The app does not need provider credentials. Enforce a sensible request-size limit at the proxy too. A fragment is excluded from ordinary HTTP requests but is still readable by the person holding the full link.
- For provider isolation, deploy the optional [separate media origin](mixtape/README.md#isolate-third-party-players-in-a-deployment). Do not host notebooks on that origin. Changing host or browser profile also changes which local notebooks you can see. Back up intentionally before migration.

## A real two-person acceptance test

1. On device A, create a listening room and send the **complete** invitation privately to B. The hostname must work on both devices; a `localhost` link only points back to the recipient's device.
2. B joins. A adds a public, embeddable video or Spotify **track**. Both should see its title. Adding an unlabeled track does a bounded server-side public title lookup, but neither phone should load a provider **player** until its listener opts in.
3. Enable both players, try a room play/pause/seek, then switch the selected song. Check the audible result, not just the clock. Autoplay, provider policy, content restrictions, ads or previews can interfere. On the silent phone, try **Hear on this device** in the player, then the native Play button or provider link; the app cannot remove those restrictions.
4. Leave on B: A should retain the queue. End the room on A: the old invitation should no longer work. Server restarts also invalidate rooms.
5. Save a *fictional* diary entry on A. It should not appear on B. Try a date postcard or album parcel separately and verify B sees a preview before import. Use only disposable test data in shared demos.
