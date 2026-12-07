# Room quorum clinic

A local regression shelf for the question: **which rooms stay available from start to finish?** It never reads your calendar. Cases describe reproducible variants of handwritten fictional schedules, not actual reservations. Every case runs the scheduling engine and a second minute-by-minute occupancy calculation. They must agree on **every start and every room name**, not just how many results there are.

From `projects/slot-finder`:

```sh
python3 -m slotfind.slot_finder_quorum_lab list
python3 -m slotfind.slot_finder_quorum_lab show Q01-0434
python3 -m slotfind.slot_finder_quorum_lab check Q01  # omit Q01 for every published chapter
```

`show` gives the options, first false headcount timeline (if any), and the equivalent CLI invocation. `calendar ID` writes a booking CSV to stdout. No install or network access is required. A relay-only start has enough rooms at each minute but not enough continuous room identities. It is **not** a valid option.

Each chapter has 13 numbered shards of 64 one-line records: 13 timing changes (−12 through +12 minutes), four lengths, four policies (strict; 3m setup/7m cleanup; confirmed only; confirmed only with 8m setup/2m cleanup), and a required quorum of 1–4. The `first` and `first_relay` fields store local minutes since midnight; `null` means not observed, not midnight. The digest covers the chronological start and full room list for each qualifying option. The template supplies unchanged calendar context.

| Chapter | Worked case | Queries | No match | With a relay trap |
| --- | --- | ---: | ---: | ---: |
| [Q01 · The room handover](q01-handover/) | `Q01-0434` | 832 | 377 | 104 |
| [Q02 · Across the lunch break](q02-split-shift/) | `Q02-0419` | 832 | 243 | 271 |
| [Q03 · Setup versus cleanup](q03-turnaround/) | `Q03-0434` | 832 | 132 | 142 |
| [Q04 · Soft holds and firm bookings](q04-tentative/) | `Q04-0402` | 832 | 338 | 110 |
| [Q05 · Whole-building pause](q05-common-break/) | `Q05-0418` | 832 | 338 | 59 |
| [Q06 · The off-grid interview](q06-grid-phase/) | `Q06-0434` | 832 | 135 | 205 |
| [Q07 · Touching shifts and a one-minute closure](q07-window-seams/) | `Q07-0434` | 832 | 142 | 233 |
| [Q08 · Nested and duplicated holds](q08-nested-holds/) | `Q08-0418` | 832 | 228 | 70 |
| [Q09 · At the first minute of the day](q09-day-open/) | `Q09-0434` | 832 | 129 | 294 |
| [Q10 · An exact midnight finish](q10-last-minute/) | `Q10-0418` | 832 | 322 | 280 |
| [Q11 · Names that survive a CSV round trip](q11-quoted-rooms/) | `Q11-0418` | 832 | 320 | 241 |
| [Q12 · The five-room review](q12-late-session/) | `Q12-0434` | 832 | 177 | 196 |
