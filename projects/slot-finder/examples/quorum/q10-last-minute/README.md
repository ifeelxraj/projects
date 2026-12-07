# Q10 · An exact midnight finish

Which meetings can finish at 24:00 without rolling their cleanup into tomorrow? Move the release of Lantern and the final start at Beacon; the working day still ends at 24:00. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q10-0418

On the 6-minute grid anchored at 24:00, request **30 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 5 legal grid starts. At the earliest, **22:18–22:48**, the eligible rooms are Beacon, Tower.

At **23:12**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 23:12 | 23:13 | Beacon, Signal |
| 23:13 | 23:29 | Beacon, Signal, Tower |
| 23:29 | 23:39 | Beacon, Lantern, Signal, Tower |
| 23:39 | 23:40 | Lantern, Signal, Tower |
| 23:40 | 23:42 | Lantern, Tower |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q10-0418
python3 -m slotfind.slot_finder_quorum_lab calendar Q10-0418 | ./slot-finder quorum --calendar - --duration 30 --at-least 2 --step 6 --anchor 24:00 --before 0 --after 0 --window 22:18-24:00 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **322** have no eligible start; **280** have at least one misleading minute-by-minute headcount. `check Q10` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
