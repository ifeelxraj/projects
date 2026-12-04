# Between Us · a little world for two

Runnable long-distance projects, together in one home. This is separate from the [general-purpose projects](../projects/).

## Start here

From the repository root, with **Node.js 22+** (no installs, API keys or accounts):

```sh
cd long-distance
npm start  # http://localhost:3000/; override with PORT if needed
```

Use a second terminal in this folder for `npm test`. `localhost` is for a same-computer tryout. Two distant devices need the **same reachable HTTPS service**. GitHub displays these project files; merging them does not host a permanent listening server.

| Space | Try this | Where the data goes |
| --- | --- | --- |
| [Second Line](second-line/) | Plan a backup call, rehearse an unexpected request and optionally use a fictional Claude Pro brief. | In memory; deliberate plan/reply downloads. No contact details or AI connection. |
| [Mixtape for Two](mixtape/) | Choose guest seats, share an invite, admit your partner, add your own playlist and chat while listening. | Seat-gated queue, chat and clock in server RAM; each device opts into provider playback. |
| [Petal Diary](petal-diary/) | Choose a day, log a note or period flow and mark a start explicitly. | Local browser storage; no automatic partner access. |
| [Red-Letter Days](red-letter-days/) | Mark an annual first hello, share a date postcard or download upcoming dates. | Local; optional note-free link or all-day `.ics`. |
| [Pocket Album](pocket-album/) | Create an anniversary album, add a small photo and export that album for your partner. | Resized JPEGs on device; optional private parcel file. |
| [Open When](open-when/) | Write a letter and send it for a future day, optionally with a separate passphrase. | Local letterbox; explicit plain or encrypted delivery link. |
| [Date Night Post](date-night/) | Draw an activity and schedule the same instant on two local clocks. | Local datebook; optional note-free invitation or timed `.ics`. |
| [Halfway Home](halfway-home/) | Coordinate two different street maps using one set of compass signals. | Only the fictional turn travels in a ticket; optional route stamps stay on-device. |
| [Common Hours](common-hours/) | Compare seven days of recurring windows in two local time zones. | Optional readable weekly-hours postcard; no calendar connection. |
| [Counterpart Café](counterpart-cafe/) | Deduce a unique café order from two different service slips. | Public slip IDs only; no live room or saved guesses. |
| [Sidewalk Post](sidewalk-post/) | Walk a short trail separately, then combine both sets of stamps. | Public prompts and explicit stamp postcards; no location or photos. |
| [Lantern Relay](lantern-relay/) | Solve a constellation with complementary switches and mail the next turn. | A snapshot link contains only game state. |

### Choose a first date together

| If you have… | Try this handoff |
| --- | --- |
| Different waking hours | Open [Lantern Relay](lantern-relay/), flip a Moon switch and send the partially lit sky. Your partner takes Sun when they wake. |
| Five minutes in different places | In [Sidewalk Post](sidewalk-post/), choose **Colour hunt → Pocket palette**. The chair version needs only things you can already see. |
| A call already open | In [Counterpart Café](counterpart-cafe/), try **Apricot Arcade → Opening bell**. Give one person the kitchen slip and compare possible orders. |
| No idea when to call | Use [Common Hours](common-hours/) to compare the whole duration across both weeks. **Copy one-call invite** shares less than a weekly-hours postcard. |
| A puzzle to play across a time difference | In [Halfway Home](halfway-home/), try **Orchard 1**, send South and mail the Amber ticket. One courier will have moved; the other was blocked. |

These five spaces don’t synchronize in the background. A link is the state at the moment it was copied. If both partners change different copies of a walk or game, those copies do not merge. Pass the latest link back and forth. The listening room remains available for live music and chat.

### Privacy in plain words

A local notebook is not a cloud account or an encrypted vault. Other users of the same browser profile can see it; clearing site data can erase it. Backups are readable files. Only a listening room syncs live; all other transfers are explicit copies. Keep room invitations private, and use the [separate player origin](mixtape/README.md#isolate-third-party-players-in-a-deployment) to isolate provider code from notebook storage. No app requests real health records, credentials or personal photos as sample data.

For a non-interactive walkthrough, run `npm run demo` here. It starts a temporary loopback-only room, admits a second client and checks it can read the track, closes it, then exercises the five private notebooks and five partner-handoff spaces with fictional data. It also matches an exact Second Line reply, holds a fictional request and prepares a Hinglish coaching brief without a model. Both seats can finish a chart, stamp a shared walk, deduce a café order, fit a whole call and get both couriers home. No provider streams, real photos or saved notebooks are used.

For actual UI coverage (including phones, partner invitations, uploads and playback commands), see the [optional browser verification guide](browser-tests/). A real two-device, provider-permitted playback check is still appropriate before deploying for others.

For deployment, health checks and a two-device acceptance test, use the [hosting checklist](between-us-hosting.md).
