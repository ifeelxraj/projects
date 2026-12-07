# Q08 · Nested and duplicated holds

Can a duplicated reservation consume a second room, or a nested cancellation erase an outer hold? Slide two identical outer holds together around a shorter inner one. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q08-0418

On the 7-minute grid anchored at 13:02, request **28 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 5 legal grid starts. At the earliest, **13:02–13:30**, the eligible rooms are Index, Quill.

At **13:23**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 13:23 | 13:40 | Index, Quill |
| 13:40 | 13:46 | Folio, Index, Quill |
| 13:46 | 13:51 | Folio, Quill |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q08-0418
python3 -m slotfind.slot_finder_quorum_lab calendar Q08-0418 | ./slot-finder quorum --calendar - --duration 28 --at-least 2 --step 7 --anchor 13:02 --before 0 --after 0 --window 13:00-14:52 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **228** have no eligible start; **70** have at least one misleading minute-by-minute headcount. `check Q08` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
