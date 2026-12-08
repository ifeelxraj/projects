# One sitting, distinct rooms

Count sessions, not seats in aggregate. Each session needs one eligible room for the **entire same time interval** as every other session. A placement is a hypothetical plan, not a calendar booking. Maximizing how many fit comes before any alphabetical tie-break.

From `projects/slot-finder`:

```sh
python3 -m slotfind.slot_finder_assignment_lab list
python3 -m slotfind.slot_finder_assignment_lab show A01-0081
python3 -m slotfind.slot_finder_assignment_lab check A01
```

Each of the [seventeen fictional venue cards](slot-finder-venue-catalog.json) has opening, turnover and closing sittings. `list` shows only published sittings. A sitting varies seven start times, seven meeting lengths, five **actual session rosters** (listed, larger first party, extra amenity, standby party, last party absent), and four calendar rules. `strict` blocks tentative bookings; `confirmed` ignores them; `setup` adds five minutes before, and `reset` adds eight minutes after, each active booking. Endpoints are half-open; adjacent work windows join but a gap does not disappear.

The stored `eligible` rows use room indices; `chosen` uses one index or `null` per session. Names and rooms are sorted exactly as in the public report. For a partial result, `short_sessions` must collectively use `short_rooms` and have too few choices: the difference in their sizes equals the unavoidable shortfall. A particular unplaced session need not be unplaceable in *every* maximum assignment. `show` translates all indices back to names. Every case checks a second solver and a physical input fingerprint before its canonical JSON line is accepted.

`python3 -m slotfind.slot_finder_assignment_lab relations A01` cross-checks related records. Extending the same interval or requiring more capacity/equipment cannot add an eligible edge; blocking tentative meetings or adding setup/reset cannot improve the maximum. Adding one session cannot reduce the number placed; removing one cannot cost two places. Those properties **do not** say that the same people keep the same rooms.
