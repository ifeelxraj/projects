# Q07 · Touching shifts and a one-minute closure

May a meeting cross touching work windows? What changes at an actual one-minute closure? Move the Maple release across the touching seam; vary the Pine booking that spans the later closure. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q07-0434

On the 4-minute grid anchored at 10:01, request **44 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 1 legal grid starts. At the earliest, **10:01–10:45**, the eligible rooms are Oak, Pine.

At **10:05**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 10:05 | 10:06 | Maple, Oak, Pine, Yew |
| 10:06 | 10:31 | Oak, Pine, Yew |
| 10:31 | 10:38 | Oak, Pine |
| 10:38 | 10:48 | Maple, Oak, Pine |
| 10:48 | 10:49 | Maple, Oak |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q07-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q07-0434 | ./slot-finder quorum --calendar - --duration 44 --at-least 2 --step 4 --anchor 10:01 --before 0 --after 0 --window 10:00-10:37 --window 10:37-11:05 --window 11:06-11:49 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **142** have no eligible start; **233** have at least one misleading minute-by-minute headcount. `check Q07` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
