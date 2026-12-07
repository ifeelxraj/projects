# Q12 · The five-room review

Which room identities survive a late start, a split shift, a manual pause and two soft holds together? Move the main review and the last huddle in opposite directions without moving the manual break. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q12-0434

On the 8-minute grid anchored at 15:04, request **49 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 1 legal grid starts. At the earliest, **16:40–17:29**, the eligible rooms are Annex, Quiet.

At **16:24**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 16:24 | 16:32 | Huddle, Media, Quiet, Review |
| 16:32 | 16:33 | Huddle, Media, Quiet |
| 16:33 | 16:38 | Annex, Huddle, Media, Quiet |
| 16:38 | 16:46 | Annex, Media, Quiet |
| 16:46 | 17:03 | Annex, Quiet |
| 17:03 | 17:09 | Annex, Quiet, Review |
| 17:09 | 17:13 | Annex, Huddle, Quiet, Review |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q12-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q12-0434 | ./slot-finder quorum --calendar - --duration 49 --at-least 2 --step 8 --anchor 15:04 --before 0 --after 0 --window 15:00-16:04 --window 16:17-17:29 --busy 15:36-15:41 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **177** have no eligible start; **196** have at least one misleading minute-by-minute headcount. `check Q12` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
