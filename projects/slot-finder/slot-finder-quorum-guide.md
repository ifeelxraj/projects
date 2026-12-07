# Room quorum clinic · find rooms that stay free

The room count at a single instant is not a booking. For an uninterrupted meeting with two hosts, the **same two rooms** must remain available from start up to (but not including) the end. Slot Finder now searches grid starts for that condition and reports the names that qualify. It never reserves a room, sends a calendar invite or connects to a calendar service.

## Try the handover

From `projects/slot-finder`, with Python 3.9 or newer:

```sh
python3 -m slotfind.slot_finder_quorum_lab at Q01-0434 09:00
python3 -m slotfind.slot_finder_quorum_lab compare Q01-0434 Q01-0442
python3 -m slotfind.slot_finder_quorum_lab calendar Q01-0434 | ./slot-finder quorum \
  --calendar - --window 09:00-10:00 --duration 1h --at-least 2 --step 5 --format json
```

- In the first half hour **Birch + Cedar** are free. In the second half **Ash + Cedar** are free. Only **Cedar** lasts the full hour: the strict query correctly prints `[]`.
- Changing only the status policy to **confirmed-only** releases Dune from its tentative hold. At **09:00**, Cedar and Dune can now both host until 10:00. `compare` distinguishes an entirely new start from an already feasible start whose room list changes.
- For another calendar, use `--near HH:MM` to rank by proximity or `--non-overlap` for a chronological, single-track sequence. Use `--limit` to truncate the **ranked** list. These are alternatives, not room assignments.

## Find and reproduce a case

The [chapter index](examples/quorum/) links all twelve scenarios, worked cases and coverage counts. Start with the [turnaround rules](examples/quorum/q03-turnaround/), the [one-minute seam](examples/quorum/q07-window-seams/), the [last start before midnight](examples/quorum/q10-last-minute/), or [rooms with commas, quotes and Unicode names](examples/quorum/q11-quoted-rooms/).

| Command after `python3 -m slotfind.slot_finder_quorum_lab` | What it gives you |
| --- | --- |
| `list` | Published chapters and their sizes. |
| `show Q12-0832` | Inputs, all qualifying options, a timeline for a misleading headcount if one exists, and the exact `slot-finder` invocation. |
| `calendar Q12-0832` | The raw booking CSV for that invocation. Working hours and manual blocks are in the command arguments. |
| `at Q01-0434 09:00` | The continuous hosts and minimum instantaneous count. Distinguishes off-grid, outside work, insufficient rooms and a relay. |
| `compare Q03-0402 Q03-0406` | The same 16-minute two-room query under two policies: turnaround loses two starts and changes the room list at two more. |
| `sheet Q01-0434 > handover.html` | A printable, self-contained HTML explanation; no JavaScript, account or network. |
| `check` / `check Q11` | Recompute every reference, or just one chapter, and compare the exact shard bytes. |

Each chapter combines **13** real timing changes with **four** lengths, **four** policies and **four** quorum thresholds: 832 distinct queries. There are **9,984 generated regression cases in 156 shards**. They are synthetic queries, not 9,984 customer calendars. The [production sweep](slotfind/slot_finder_quorum.py) works on intervals of admissible start times. The [independent checker](slotfind/slot_finder_quorum_clinic.py) paints raw work and booking minutes into bitsets and tests every grid-aligned meeting against each room separately. It compares the exact chronological `(start, room names)` sequence, including the empty sequence. A digest covers all options, not only the first one.

## Verify the December 8 landing

The exclusive starting revision is `b7bf969713b13fe5ae651eeecf3359fb0897142f`, the already-merged December 7 delivery. **None of that delivery is counted again.** Work used the actual India-local clock (`+05:30`); the overnight run started on December 7 **UTC** and December 8 **IST**. This is why a UTC-midnight filter is not the local-day audit.

From a full checkout containing these commits:

```sh
start=b7bf969713b13fe5ae651eeecf3359fb0897142f
end=$(git log --all -1 --format=%H --fixed-strings --grep='docs(slot-finder): publish the twelve-chapter quorum guide and December 8 handoff')
python3 tools/projects_slot_finder_quorum_history.py "$start" "$end" \
  --day 2026-12-08 --offset +05:30 --complete --expect-originals 10000
```

The audit reads commit parents, bylines, actual addition hunks and final blobs; it never runs code from a supplied `--repo` clone. Expect **9,984 one-query additions and 16 supporting changes**. The twelve ordinary PR merge commits on `main` are separate, not part of the 10,000 originals. GitHub's personal profile is a separate index: measure its December 8 reading instead of inferring it from a Git count.
