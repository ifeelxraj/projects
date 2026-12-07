# Q11 · Names that survive a CSV round trip

Do punctuation and non-ASCII names still refer to the same four physical rooms? Move the comma-named room and the quoted room independently; a cancelled duplicate does not take either away. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q11-0418

On the 5-minute grid anchored at 11:47, request **25 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 4 legal grid starts. At the earliest, **11:47–12:12**, the eligible rooms are Studio "A", कमरा.

At **11:57**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 11:57 | 11:59 | Studio "A", Studio, A, कमरा |
| 11:59 | 12:13 | Studio "A", कमरा |
| 12:13 | 12:17 | Café, Studio "A", कमरा |
| 12:17 | 12:22 | Café, कमरा |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q11-0418
python3 -m slotfind.slot_finder_quorum_lab calendar Q11-0418 | ./slot-finder quorum --calendar - --duration 25 --at-least 2 --step 5 --anchor 11:47 --before 0 --after 0 --window 11:45-13:20 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **320** have no eligible start; **241** have at least one misleading minute-by-minute headcount. `check Q11` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
