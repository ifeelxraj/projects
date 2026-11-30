# Mixtape for Two

A private, temporary listening room for two distant windows. Paste a public music link instead of uploading media. Start the Between Us server from the parent directory; this app uses that same origin for its room API.

## A date in two browsers

1. Run `npm start` in `long-distance/` on a host reachable by both people. Use HTTPS outside localhost. Hosting just the HTML on GitHub is not a live room service.
2. Open `/mixtape/`, create a room, and privately send **Copy invitation**. Your partner opens it and chooses **Join**.
3. Add a YouTube video or Spotify **track**, then both choose **Enable player** on your own device. Use the room's play/pause/seek controls. The server clock is authoritative; readers poll and correct noticeable drift. Resync after a browser blocks playback.
4. Queue, reorder, pin a dedication or send a heart. **Leave** detaches only your device. **End** deletes the room. **Save track list** downloads public links, not audio or the invitation.

No downloads, DRM bypass, OAuth tokens or provider polling are needed. Providers may show ads, restrict embedding, offer previews or require a user gesture/account. This is best-effort co-listening, not guaranteed sample-accurate playback or Spotify Jam. Open-provider links remain available. An enabled third-party player receives ordinary connection information.

Anyone holding the complete invitation can read/control the room. The token is in the fragment and sent only in the Authorization header. Queues/notes are in server RAM, not encrypted end-to-end. Rooms expire after 2h idle or 12h total and vanish on restart. Do not put sensitive details in dedications.
