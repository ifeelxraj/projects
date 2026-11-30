# Petal Diary

A device-only period calendar and journal. From `long-distance/`, run `npm start` with Node 22+ and open `/petal-diary/`. The private notebook never syncs to a listening room or another device.

## Your first check-in

Choose a date, enter a note, mood, flow or comfort, then **Save my day**. Mark the first day of a period manually; consecutive flow days do not create extra starts. Calendar highlights mean a saved observation, not a prediction. The shelf lets you search/edit/delete one day. Use the backup panel to move data intentionally or to erase this diary.

**Private by default:** entries live in this browser's local storage, accessible to someone with this browser profile. Not encrypted, uploaded or automatically shared. Clearing site data or private browsing can lose records. Backup JSON is sensitive: save privately. A support request copies a preset sentence only; it never includes dates or notes.

**Patterns are descriptive, not a diagnosis.** The optional estimate uses the median of up to six recorded intervals after at least three marked starts. Irregular or missing records reduce its usefulness. It is not a fertility/contraception tool. For personal health concerns, talk to a qualified clinician.

Start reading at [the day model](petal_diary_model.mjs), then [the interval summary](petal_diary_patterns.mjs). Run `npm test` in the parent folder for offline tests.
