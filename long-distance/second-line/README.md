# Second Line

An intentional backup check-in for two people living apart. Agree on a route you already know before you need it. The planner never asks for a phone number, login, secret phrase or message. It does not call, track or verify either person.

Run `npm start` from `long-distance/` (Node 22+) and open `/second-line/`. Choose two time zones and the first local window, a call length, a gap **after that window ends**, and a previously agreed route. The call sheet shows one pair of real instants on both clocks. Skipped local times are rejected; repeated times require choosing the intended UTC offset. A missed call alone is not evidence of compromise or an emergency.

Start with [the appointment rules](second_line_plan.mjs). Run `npm test` from the parent folder.

## Pass the plan to your partner

Download the plan or copy its JSON, and send it privately yourself. It contains a random revision ID, a UTC instant, duration, retry gap and route **category**. That still reveals when you intend to call. The card is neither encrypted nor signed. The calendar export has two tentative UTC events and no alarms, addresses or attendee list.

Your partner chooses their own time zone, opens **Exchange a card**, and previews the plan before choosing a future window or **Neither works**. They send the downloaded reply back manually. On the sender’s device, the reply must match the exact original plan, not just the same ID. If the page was reloaded, reopen the saved plan, choose **Reopen as my original plan**, then read the reply. Preparing the plan again creates a different revision. A matching card is **not evidence of who sent it**; anyone with a copy can edit it. Plans are not saved automatically, and neither import nor export sends a notification.

## Rehearse a suspicious request

Under **When the message feels off**, choose a new-contact request, unexpected sign-in, changed travel payment, or surprise album invitation. Play the recipient. Each has two endings: nobody answers on the known route, or the partner says the request was not theirs. A missed decision explains the risk without advancing the round. Try the other choice and compare the three-step debrief together. In particular, **no answer means still unconfirmed**: do not approve, pay, or replace details just because a window elapsed. Use the service’s official app or support route for real account recovery; this exercise does not diagnose a real incident.
