# Mixtape for Two

One laptop hosts the room; each listener’s phone plays its own provider stream. The queue starts empty. Choose the music yourself, admit your guests, and open **Room chat** without leaving the player.

## Start a listening date from Windows

1. Extract the updated project and open PowerShell **in its `long-distance` folder**, next to `package.json`. Stop any old Node server with Ctrl+C. With Node 22 or newer, run `npm start`. No `npm install` or provider account is needed for a room.
2. In a **second** terminal, run `cloudflared tunnel --url http://127.0.0.1:3000`. If that tunnel is already running on the same laptop/port, leave it running. Keep the laptop awake and both processes open. Open the tunnel’s current **HTTPS** address followed by `/mixtape/`, **not** `localhost`, on the host phone. Quick Tunnels are temporary; the public hostname can change when restarted.
3. Enter your host name, choose **1–8 guest seats** (not counting yourself; choose **1** for a private date), then **Create our room → Copy invitation**. Send the complete link privately. Each guest enters a name and chooses **Ask to join**. In **At the door**, admit the name you recognize, or decline it. Names are chosen by the guest, not verified identities.
4. Paste a song link. Its provider title appears **before** you press **Add to our mixtape**. A custom title overrides it. If the provider can’t supply the name, you can still add and rename the song. Only its normalized public URL is used for the server’s oEmbed lookup; this does not connect either player.
5. Choose **Play & listen here** on one phone and **Listen here** on the other. If a phone is silent, tap **Hear on this device** *inside its player* or use the provider’s native Play/unmute. Check media volume and Bluetooth output. Each listener must opt in; the host cannot grant autoplay permission on someone else’s phone.
6. Choose **Room chat**, send a message, then switch back to **Queue & library**. The player stays mounted. Admitted guests can chat and operate the shared queue/transport. **Leave this device** releases a guest seat. Only the host can release other seats or **End room for everyone**.

### What Sync does (and doesn’t do)

**Sync room players** takes fresh server-clock samples, reads the latest room state and sends one shared cue to the connected players. They prepare at the same song position for a near-future server time. Late devices catch up. A short-held HTTP poll delivers changes without waiting for a periodic refresh. A deliberate Sync during a song can briefly pause it to cue everyone together; **Hear on this device** is local recovery and does not pause your partner.

**Player vs room** is this device’s estimated offset from the room playhead, based on the provider player’s position, not a second copy of the room clock. “Waiting for a settled player position” means there’s no current measurement. **Last sync check** shows each named listener’s one-time reading after the cue, or “needs a tap”, “not connected”, or “no report”. It is not a continuous or acoustic measurement. Try the same embeddable track in foreground Safari/Chrome; if one phone has an ad, is buffering or has a preview, wait for the same content. The app cannot measure speaker/Bluetooth delay, make two different streams identical, or promise 100% sync. Use room controls to pause, seek or skip for everyone. Native controls change only the local player.

## Bring your own playlist

Under **Queue & library → Import a playlist**, preview the tracks privately, then choose **Add these songs to our queue**. Order is preserved; the preview shows what fits in the 30-song queue and flags skipped or remaining items. This adds links, not audio, and never modifies your provider playlist.

| What you have | How to use it |
| --- | --- |
| No API setup | Open **Use an export or song links**. Paste individual Spotify track / YouTube video links, one per line. Or choose an individual YouTube Takeout playlist CSV (`Video ID` column), or a Spotify account-data `Playlist*.json` with `playlists[].items[].track.trackUri`; select a playlist, then preview. The file is parsed on-device. Only the selected track links go to the laptop for title lookup. A private video itself may still be unplayable. |
| YouTube or YouTube Music playlist URL | With YouTube Data API configured below, paste a **public or unlisted** playlist link and preview. Private/deleted items and inaccessible playlists cannot be fetched by an API key. For a private list use your own export instead; you do not have to make it public. |
| Spotify account | With Spotify configured below, choose **Connect Spotify → Continue on Spotify**. Approve in the provider tab and return to the **same room tab**. Choose **Show my playlists**, select one you own or collaborate on (or paste its playlist URL), and preview. Local files, episodes, and unavailable tracks aren’t imported. |

### Optional provider setup on the laptop

- **YouTube:** In Google Cloud, enable **YouTube Data API v3** and create a key restricted to that API. Playlist reads use [`playlistItems.list`](https://developers.google.com/youtube/v3/docs/playlistItems/list). Keep the key on the laptop and set an appropriate quota; admitted listeners share it. No Google account sign-in is requested from guests.
- **Spotify:** In the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), configure a Web API app and register the **exact** redirect URI shown by **Set up playlist links on the laptop** in the room: `https://YOUR-ACTUAL-HOST/api/spotify/callback`. Add the listeners permitted to use the app if it’s in development mode. Spotify’s developer-account, access and quota rules apply. For local-only testing use `http://127.0.0.1:3000/api/spotify/callback` and open the room on `127.0.0.1`, not `localhost`. Use a stable HTTPS hostname if possible; when a Quick Tunnel hostname changes, update both the dashboard and the environment setting. This uses [authorization code with PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow). **No client secret, streaming scope or password is needed.**

Set only the features you want in the **same PowerShell window** that will start Node. Replace the example values locally. Don’t put keys in Git, a URL, or the room chat:

```powershell
$env:YOUTUBE_API_KEY = 'your YouTube Data API key'
$env:SPOTIFY_CLIENT_ID = 'your Spotify app client ID'
$env:SPOTIFY_REDIRECT_URI = 'https://YOUR-ACTUAL-HOST/api/spotify/callback'
npm start
```

Restarting Node clears the old room, so configure first, then create a **fresh** invitation. Open Spotify Connect in a regular top-level browser tab that allows first-party cookies. Authorization is read-only (`playlist-read-private`, `playlist-read-collaborative`); one short-lived access token stays in server memory for **that seat only**. No refresh token is retained. Reconnect on expiry, or use **Disconnect Spotify**; you can also revoke the app in your Spotify account. Connecting a library does **not** unlock full-track playback, Spotify Jam, ad removal or a shared subscription.

## Privacy, seats and lifetime

- The fragment in the shareable link is **request-only**. A pending guest can check or cancel their own request, but cannot see the playlist, names, chat, or player clock. The host and each guest use distinct private seat keys in same-origin JSON POST bodies, never in invitation URLs. Legacy bearer clients need an admitted seat too. Refreshing the same tab restores its seat via `sessionStorage` where available. Keep the host tab open; the invitation cannot recover host privileges on another device.
- Names, the queue, and the last 100 chat messages are in the hosting process’s RAM, **not** end-to-end encrypted. The laptop operator and admitted members can read the conversation, including retained history. Unresponsive guest seats are reclaimed after 3 minutes without a check-in. The room expires after 2 hours idle or 12 hours total, or when the host ends it or Node restarts. **Save track list** exports public links, not chat, account tokens or an invitation.

## Isolate third-party players in a deployment

The room loads first-party code. On consent, the player document loads the official SDK; its message port receives only the selected provider/queue identifiers and timing information, never seat keys, chat or account credentials. Without origin isolation, third-party scripts run under the same browser origin as the room and notebooks. Use a trusted profile for the simple laptop setup. For stronger separation, serve the player from its own HTTPS origin:

```sh
# Main service, with its own reachable HTTPS origin
PLAYER_ORIGIN=https://player.example.org npm start
# Separate origin, routed to this process
PLAYER_ONLY=1 PORT=3001 npm start
```

The player host serves only playback assets and must permit framing by the main site. Do not host notebooks there. See the [hosting checklist](../between-us-hosting.md).
