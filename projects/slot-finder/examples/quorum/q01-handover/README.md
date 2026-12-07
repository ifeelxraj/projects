# Q01 · The room handover

If two rooms are always free, are the same two free for the full hour? Move the handover between Birch and Ash; one booking ends exactly when the other starts. All bookings are fictional; the window and grid stay fixed as the booking times move.

## Replay Q01-0434

On the 5-minute grid anchored at 09:00, request **60 minutes** and at least **2** continuous hosts. With zero timing shift and the strict policy: 0 legal grid starts.

At **09:00**, every minute has at least 2 free rooms, but fewer than 2 of the **same** rooms last for the whole meeting. The minute evidence changes as follows:

| From | Until (exclusive) | Free rooms |
| --- | --- | --- |
| 09:00 | 09:30 | Birch, Cedar |
| 09:30 | 10:00 | Ash, Cedar |

From `projects/slot-finder`, inspect the evidence or pipe the emitted calendar through the real command:

```sh
python3 -m slotfind.slot_finder_quorum_lab show Q01-0434
python3 -m slotfind.slot_finder_quorum_lab calendar Q01-0434 | ./slot-finder quorum --calendar - --duration 60 --at-least 2 --step 5 --anchor 09:00 --before 0 --after 0 --window 09:00-10:00 --format json
```

## Coverage

The [input template](slot-finder-quorum-chapter.json) defines the work windows, bookings, statuses and timing changes. Thirteen shifts × four meeting lengths × four policies × four room thresholds = **832** distinct queries. **377** have no eligible start; **104** have at least one misleading minute-by-minute headcount. `check Q01` reproduces all choices and compares the stored evidence byte for byte. [Clinic index](../).
