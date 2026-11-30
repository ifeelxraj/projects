# Red-Letter Days

A personal anniversary and reunion calendar for the dates that mean something to two people. Run `npm start` from `long-distance/` with Node 22+ and visit `/red-letter-days/`. Saved milestones belong to this browser.

## Use it on an anniversary

- Name a date, choose its original day and select **Once** (visit/reunion) or **Every year**. February 29 anniversaries can fall on February 28 or March 1 in other years.
- Select a calendar day to see all its milestones. **Coming up** counts whole local calendar days, not 24-hour blocks, and **Our story** retains past one-time events.
- **Export next dates** creates an all-day `.ics` with one occurrence per milestone, not a perpetual subscription. Re-export for another year. It excludes personal notes.
- **Share date** includes the title, date, category and recurrence in a readable link. It is not encryption. A recipient must choose **Add to my calendar**. No ongoing synchronization is implied.
- A private JSON backup also contains notes. Only use it for intentional backup/restore. Clearing this browser can erase the calendar.

Read [the recurrence rules](red_letter_days_occurrences.mjs) or [the iCalendar writer](red_letter_days_ics.mjs). Run `npm test` one directory up.
