# Mixtape for Two

A private, temporary listening room for two distant windows. Paste a public music link instead of uploading media. Start the Between Us server from the parent directory; this app uses that same origin for its room API.

## A date in two browsers

1. Run `npm start` in `long-distance/` on a host reachable by both people. Use HTTPS outside localhost. Hosting just the HTML on GitHub is not a live room service.
2. Open `/mixtape/` and choose **Create our room**. You do not need an invitation to start one. Use **Copy invitation** inside the room (or copy the selected link if the preview blocks clipboard access). Send that link privately, not the address of the preview wrapper. Your partner opens it and chooses **Join their room**.
3. Add a YouTube video or Spotify **track**, then both choose **Enable player** on your own device. Use the room's play/pause/seek controls. The server clock is authoritative; readers poll and correct noticeable drift. Resync after a browser blocks playback.
4. Queue, reorder, pin a dedication or send a heart. **Leave** detaches only your device. **End** deletes the room. **Save track list** downloads public links, not audio or the invitation.

No downloads, DRM bypass, OAuth tokens or provider polling are needed. Providers may show ads, restrict embedding, offer previews or require a user gesture/account. This is best-effort co-listening, not guaranteed sample-accurate playback or Spotify Jam. Open-provider links remain available. An enabled third-party player receives ordinary connection information.

Anyone holding the complete invitation can read/control the room. The invitation key lives in the link fragment (`#room=…`), which the browser does not send when opening the page. To read, edit or close a room, the browser sends the key in a same-origin JSON POST body, never in an API URL. This also works when a preview gateway uses the Authorization header itself. Queues/notes are in server RAM, not encrypted end-to-end. Rooms expire after 2h idle or 12h total and vanish on restart. Do not put sensitive details in dedications.

## Isolate third-party players in a deployment

The room's page loads only first-party modules. After **Enable player**, a dedicated document loads the official SDK. Its message port receives only the selected provider ID, a queue identity and a clock—not the invitation, notes or song labels. Only the provider device document sends its embedding **origin** as referrer for player identification. Without an isolated origin, provider scripts run with the same browser origin as the notebooks. Enable them only on a trusted profile.

For a deployment that holds private journals, use a **separate HTTPS origin** for the device. Deploy the same `long-distance/` code on two hosts:

```sh
# Main host (replace the example origin with your real HTTPS device origin)
PLAYER_ORIGIN=https://player.example.org npm start
# Separate player host: route its HTTPS origin to this process
PLAYER_ONLY=1 PORT=3001 npm start
```

`PLAYER_ONLY=1` serves only the bridge and media adapter files. Browser origin isolation separates provider scripts from the main host's local storage, DOM and room API. The player host must allow framing by your main host; do not put room secrets in either hostname or proxy logs.
