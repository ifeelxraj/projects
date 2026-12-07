# Q04 · Soft holds and firm bookings

When a tentative hold is ignored, which entire meetings actually reappear? Slide both soft holds, leaving confirmed bookings and cancelled holds in place. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q04-0402

On the 6-minute grid anchored at 14:03, request **21 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 3 legal grid starts. At the earliest, **14:03–14:24**, the eligible rooms are Ochre, Pearl.

At **14:09**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 14:09 | 14:12 | Amber, Ochre, Pearl |
| 14:12 | 14:19 | Ochre, Pearl |
| 14:19 | 14:28 | Indigo, Ochre, Pearl |
| 14:28 | 14:30 | Indigo, Pearl |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q04-0402
python3 -m slotfind.slot_finder_quorum_lab calendar Q04-0402 | ./slot-finder quorum --calendar - --duration 21 --at-least 2 --step 6 --anchor 14:03 --before 0 --after 0 --window 14:00-15:45 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **338** have no eligible start; **110** have at least one misleading minute-by-minute headcount. `check Q04` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
