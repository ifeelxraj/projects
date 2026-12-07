# Q06 · The off-grid interview

An apparently long gap need not contain a legal start on an eleven-minute grid. Which gaps do? Slide the Red booking relative to a fixed 09:07 grid; Blue moves the other way. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q06-0434

On the 11-minute grid anchored at 09:07, request **34 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 2 legal grid starts. At the earliest, **09:07–09:41**, the eligible rooms are Blue, Gold.

At **10:13**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 10:13 | 10:19 | Green, Red |
| 10:19 | 10:20 | Blue, Green, Red |
| 10:20 | 10:23 | Blue, Gold, Green, Red |
| 10:23 | 10:47 | Blue, Gold, Red |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q06-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q06-0434 | ./slot-finder quorum --calendar - --duration 34 --at-least 2 --step 11 --anchor 09:07 --before 0 --after 0 --window 09:03-11:01 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **135** have no eligible start; **205** have at least one misleading minute-by-minute headcount. `check Q06` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
