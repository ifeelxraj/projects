# Q09 · At the first minute of the day

Does setup before midnight consume minutes from a different day? Vary the early release of Desk A and the delayed arrival of Desk B; setup clamps at 00:00. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q09-0434

On the 3-minute grid anchored at 00:00, request **39 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 6 legal grid starts. At the earliest, **00:45–01:24**, the eligible rooms are Desk A, Desk D.

At **00:00**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 00:00 | 00:01 | Desk A, Desk B, Desk D |
| 00:01 | 00:13 | Desk B, Desk D |
| 00:13 | 00:19 | Desk B, Desk C, Desk D |
| 00:19 | 00:27 | Desk B, Desk C |
| 00:27 | 00:31 | Desk A, Desk B, Desk C |
| 00:31 | 00:39 | Desk A, Desk C |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q09-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q09-0434 | ./slot-finder quorum --calendar - --duration 39 --at-least 2 --step 3 --anchor 00:00 --before 0 --after 0 --window 00:00-01:39 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **129** have no eligible start; **294** have at least one misleading minute-by-minute headcount. `check Q09` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
