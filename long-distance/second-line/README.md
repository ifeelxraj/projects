# Second Line

An intentional backup check-in for two people living apart. Agree on a route you already know before you need it. The planner never asks for a phone number, login, secret phrase or message. It does not call, track or verify either person.

Run `npm start` from `long-distance/` (Node 22+) and open `/second-line/`. Choose two time zones and the first local window, a call length, a gap **after that window ends**, and a previously agreed route. The call sheet shows one pair of real instants on both clocks. Skipped local times are rejected; repeated times require choosing the intended UTC offset. A missed call alone is not evidence of compromise or an emergency.

Start with [the appointment rules](second_line_plan.mjs). Run `npm test` from the parent folder.
