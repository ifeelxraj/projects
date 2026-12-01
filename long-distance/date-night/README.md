# Date Night Post

Plan a small long-distance date across two time zones. Get a free activity idea, choose a time, and mail a plan. Run `npm start` from `long-distance/` using Node 22+ and open `/date-night/`.

## Plan the same hello on two clocks

Draw a free idea by time budget/energy, read the steps and choose **Plan this idea**. Enter both IANA zones (such as `Asia/Kolkata` and `Europe/London`), a **local start in your zone** and a length. Check both date/time labels before saving. A day can change between partners. A skipped clock-change time is rejected; a repeated hour has two selectable occurrences. Fixed instants are stored, not floating wall times.

**Find a shared window** suggests starts (not entire free appointments) on a half-hour grid in the next 48 hours. Local windows can cross midnight; equal start/end means all day. For complete calls that must fit two weekly routines, use [Common Hours](../common-hours/). It can return a single chosen appointment to this datebook without importing the routine. No external calendars are accessed. The local datebook warns about overlap, tracks completed dates, and exports timed `.ics` files.

**Invite my person** includes only the title, instant, length and both zones. Anyone with the link can read these details; it omits private notes. The recipient deliberately accepts an independent local copy. Removing/rescheduling one copy sends no notification. Send a fresh invitation if the time changes.

Read [the zone resolver](date_night_zones.mjs), [activity deck](date_night_deck.mjs) and [plan rules](date_night_plans.mjs). Run the shared `npm test` from the parent folder.
