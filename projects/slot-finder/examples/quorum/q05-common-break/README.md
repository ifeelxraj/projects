# Q05 · Whole-building pause

Can any room bypass a break that applies to the entire building? Delay the West reservation and vary when the East reservation ends near the all-room pause. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q05-0418

On the 5-minute grid anchored at 08:00, request **27 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 3 legal grid starts. At the earliest, **09:05–09:32**, the eligible rooms are East, West.

At **08:55**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 08:55 | 09:03 | North, South, West |
| 09:03 | 09:04 | South, West |
| 09:04 | 09:20 | East, South, West |
| 09:20 | 09:22 | East, West |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q05-0418
python3 -m slotfind.slot_finder_quorum_lab calendar Q05-0418 | ./slot-finder quorum --calendar - --duration 27 --at-least 2 --step 5 --anchor 08:00 --before 0 --after 0 --window 08:00-10:05 --busy 08:44-08:51 --busy 09:42-09:45 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **338** have no eligible start; **59** have at least one misleading minute-by-minute headcount. `check Q05` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
