# Mixtape for Two

A private, temporary listening room for two distant windows. Paste a public music link instead of uploading media. Start the Between Us server from the parent directory; this app uses that same origin for its room API.

## A date in two browsers

1. Run `npm start` in `long-distance/` on a host reachable by both people. Use HTTPS outside localhost. Hosting just the HTML on GitHub is not a live room service.
2. Open `/mixtape/` and choose **Create our room**. You do not need an invitation to start one. Use **Copy invitation** inside the room (or copy the selected link if the preview blocks clipboard access). Send that link privately, not the address of the preview wrapper. Your partner opens it and chooses **Join their room**.
3. Add a YouTube video or Spotify **track**, then choose **Play & listen here**. Your partner taps **Listen here** on their own phone. Use the room's play/pause/seek controls. The server clock is authoritative; readers poll and correct noticeable drift. If the browser blocks sound, tap **Hear on this device** inside its player.
4. Queue, reorder, pin a dedication or send a heart. **Leave** detaches only your device. **End** deletes the room. **Save track list** downloads public links, not audio or the invitation.

No downloads, DRM bypass, OAuth tokens or provider polling are needed. Providers may show ads, restrict embedding, offer previews or require a user gesture/account. This is best-effort co-listening, not guaranteed sample-accurate playback or Spotify Jam. Open-provider links remain available. An enabled third-party player receives ordinary connection information.

Anyone holding the complete invitation can read/control the room. The invitation key lives in the link fragment (`#room=…`), which the browser does not send when opening the page. To read, edit or close a room, the browser sends the key in a same-origin JSON POST body, never in an API URL. This also works when a preview gateway uses the Authorization header itself. Queues/notes are in server RAM, not encrypted end-to-end. Rooms expire after 2h idle or 12h total and vanish on restart. Do not put sensitive details in dedications.

## Isolate third-party players in a deployment

The room's page loads only first-party modules. After **Listen here** or **Play & listen here**, a dedicated document loads the official SDK. Its message port receives only the selected provider ID, a queue identity and a clock—not the invitation, notes or song labels. Only the provider device document sends its embedding **origin** as referrer for player identification. Without an isolated origin, provider scripts run with the same browser origin as the notebooks. Enable them only on a trusted profile.

For a deployment that holds private journals, use a **separate HTTPS origin** for the device. Deploy the same `long-distance/` code on two hosts:

```sh
# Main host (replace the example origin with your real HTTPS device origin)
PLAYER_ORIGIN=https://player.example.org npm start
# Separate player host: route its HTTPS origin to this process
PLAYER_ONLY=1 PORT=3001 npm start
```

`PLAYER_ONLY=1` serves only the bridge and media adapter files. Browser origin isolation separates provider scripts from the main host's local storage, DOM and room API. The player host must allow framing by your main host; do not put room secrets in either hostname or proxy logs.

## When the room is playing but one phone is silent

**Room playing** describes the shared clock; **This device** describes only the player in front of you. Hosting the room doesn't grant that phone audio permission. **Play & listen here** starts the shared clock and connects the phone you tapped. On a phone joining an already-playing room, choose **Listen here**. No guest player loads just because the host pressed Play.

If **This device** says **A tap is needed** or **Player muted**, tap **Hear on this device** *inside the player on the silent phone*. That tap requests local playback at the current room position without pausing or restarting your partner. You can also tap the provider’s own Play/unmute control. If the local player reports playing but you hear nothing, check media volume and the selected headphones/Bluetooth output. Use a normal foreground Safari or Chrome tab if a messaging app's browser restricts media. A private, unavailable, region-blocked or preview-only track cannot be made playable by syncing it.

**Song names:** adding an unlabeled link asks its provider’s public oEmbed service for the title. Only the normalized public video/track URL goes from the Node server to YouTube or Spotify; no invitation, cookies, dedications or personal labels are forwarded. Both seats see the same resulting title. A custom title skips this lookup. If metadata is unavailable, the song is still queued and you can name the selected track in the room.

**On the turntable:** Tap a queue title, Previous or Next to switch songs for both seats without changing whether the room is paused or playing. Drag **Seek for both** when the local player reports a duration; otherwise use minutes:seconds. The native player controls are local, not room edits.
