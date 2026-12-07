# Q03 · Setup versus cleanup

How do asymmetric buffers change the last feasible start before a booking and the first after it? Move the start of the Kiln cleanup and the end of the Press booking in opposite directions. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q03-0434

On the 5-minute grid anchored at 12:02, request **40 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 2 legal grid starts. At the earliest, **13:07–13:47**, the eligible rooms are Bench, Kiln.

At **13:02**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 13:02 | 13:05 | Kiln, Wash |
| 13:05 | 13:08 | Bench, Kiln, Wash |
| 13:08 | 13:14 | Bench, Kiln |
| 13:14 | 13:37 | Bench, Kiln, Press |
| 13:37 | 13:42 | Bench, Kiln, Press, Wash |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q03-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q03-0434 | ./slot-finder quorum --calendar - --duration 40 --at-least 2 --step 5 --anchor 12:02 --before 0 --after 0 --window 12:00-13:52 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **132** have no eligible start; **142** have at least one misleading minute-by-minute headcount. `check Q03` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
