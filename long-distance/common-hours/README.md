# Common Hours

Find **whole calls** in the intersection of two recurring weekly windows. Run `npm start` in `long-distance/` with Node 22+ and visit `/common-hours/`. Use IANA zones, not a fixed assumption about the time difference.

- Enter your zone, days and quarter-hour range. Days refer to when a window **starts**: Friday 23:00–01:00 includes early Saturday, not early Friday. Equal endpoints are rejected rather than silently sharing an entire day.
- If useful, **Copy my weekly hours** and send them privately. Opening the postcard fills **Their hours** on the recipient’s page, not the recipient’s own schedule. Or fill both panels manually and share nothing.
- Choose the first date in your zone and the required call length. The finder checks seven local dates on a 15-minute grid and shows only continuous real-time overlaps long enough for the whole future call. A repeated hour is real twice; a skipped hour is not manufactured. Both local labels include UTC offsets. Choose the beginning, middle or end of a window to compare a **specific call**, not the entire overlap. Duplicate placements are omitted when a window is tight.

Under a particular placement, **Copy one-call invite** includes just that instant, length and the zones, not the weekday pattern. Your partner can preview it in Date Night Post and choose whether to keep it. **Preview in my datebook** preserves your own clock first. **Download call .ics** writes one UTC event. Neither action sends a notification.

This is not a calendar integration. It cannot know about other appointments. The link contains your routine (zone, weekdays and range) in readable form. No names, calendar access, live service, saved weekly schedule or automatic notifications. A received snapshot does not change when its sender edits their hours.

## Where to start reading

[The window finder](common_hours_windows.mjs) handles real instants, overnight weekday ownership and the postcard schema. It reuses the [existing zone formatter](../date-night/date_night_zones.mjs). Use `npm test` in the parent folder.
