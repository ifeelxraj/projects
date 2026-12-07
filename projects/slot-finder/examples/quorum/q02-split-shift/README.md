# Q02 · Across the lunch break

Which starts survive two work windows when a single booking crosses the closed interval? Slide the Archive booking across lunch and move the Gallery reopening. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q02-0419

On the 7-minute grid anchored at 09:21, request **33 minutes** and at least **3** continuous hosts. With zero timing shift and the strict policy: 1 legal grid starts. At the earliest, **09:21–09:54**, the eligible rooms are Archive, Gallery, Loft.

At **09:28**, every minute has at least 3 free rooms, but fewer than 3 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 09:28 | 09:44 | Archive, Gallery, Loft |
| 09:44 | 10:00 | Archive, Gallery, Loft, Studio |
| 10:00 | 10:01 | Archive, Loft, Studio |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q02-0419
python3 -m slotfind.slot_finder_quorum_lab calendar Q02-0419 | ./slot-finder quorum --calendar - --duration 33 --at-least 3 --step 7 --anchor 09:21 --before 0 --after 0 --window 09:20-10:18 --window 10:38-11:45 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **243** have no eligible start; **271** have at least one misleading minute-by-minute headcount. `check Q02` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
