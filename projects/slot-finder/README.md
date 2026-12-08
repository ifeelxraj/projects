# Slot finder

Give it working hours and a list of bookings. It shows when everyone is free,
or which room can host a meeting at a time you choose. It reads local files;
it does not connect to a calendar, make reservations or convert time zones.
Python 3.9+, no install.

```sh
cd projects/slot-finder
./slot-finder free --window 09:00-12:00 --busy 10:00-10:30
make demo
make test
```

The demo reads [a fictional shared morning](examples/slot-finder-morning-bookings.csv) and
returns two 30-minute alternatives nearest 10:00: **10:00–10:30** and
**09:45–10:15**. Overlap between alternatives is intentional. Use
`--non-overlap` instead of `--near` to build an actual sequence of appointments.
The launcher also works from another directory; `python3 -m slotfind` works
from the project root. Each command has its own `--help`.

The runnable file is now named `slot-finder` (previously `find-slots`). The
`make` targets, `python3 -m slotfind`, and command options are unchanged.

## Where to start reading

To see how a 30-minute meeting gets suggested, start with **free time**: the
planner first removes booked minutes, then tries possible meeting starts in
the gaps that remain.

| File | What it does |
| --- | --- |
| [slot-finder](slot-finder) → [slot_finder_commands.py](slotfind/slot_finder_commands.py) | Starts the program and handles questions like `free`, `slots` and `rooms`. |
| [slot_finder_calendar_reader.py](slotfind/slot_finder_calendar_reader.py) | Reads the room names and booking times from a calendar CSV. |
| [slot_finder_time_ranges.py](slotfind/slot_finder_time_ranges.py) | Converts `09:15` to minutes and represents a start/end pair. |
| [slot_finder_free_time.py](slotfind/slot_finder_free_time.py) | Subtracts booked periods from working hours. |
| [slot_finder_meeting_slots.py](slotfind/slot_finder_meeting_slots.py) | Finds meeting starts that fit completely inside a free block. |
| [slot_finder_schedule.py](slotfind/slot_finder_schedule.py) | Brings working hours, rooms and bookings together to answer queries. |
| [slot_finder_output.py](slotfind/slot_finder_output.py) | Prints the answers as text, JSON or CSV. |

The [examples](examples/) contain sample bookings and a command to try. The
[tests](tests/) are named `test_slot_finder_` plus the feature they check.

## Queries

| Command | Question |
| --- | --- |
| `free [--min 30m]` | Which maximal free blocks meet the minimum length? |
| `slots --duration 30m` | Which fixed-length meetings fit? `--step` sets start spacing (default 15m); `--anchor HH:MM` sets the grid phase. `--limit N` is applied **after** ranking or packing. |
| `summary [--duration 30m]` | How many working minutes are occupied/free? With a duration, how many nonoverlapping grid-aligned meetings really fit? |
| `explain START-END` | Is the entire requested interval inside work hours and free? Show the intersecting resource/manual blocks, including buffers. |
| `rooms START-END` | Which individual resources can host the **whole** request? Two rooms free for half each are not a match. |

```sh
./slot-finder rooms 10:30-11:00 --calendar examples/slot-finder-morning-bookings.csv
./slot-finder explain 10:25-10:30 --before 5m --calendar examples/slot-finder-morning-bookings.csv
./slot-finder summary --window 09:00-12:00 --calendar examples/slot-finder-morning-bookings.csv --duration 30m --format json
```

## Inputs and outputs

- Default work hours are `09:00-17:00`. Repeat `--window` for split shifts and
  `--busy` for manual blocks that apply to **every** resource.
- Repeat `--calendar FILE` for UTF-8 booking CSVs; `--calendar -` reads stdin
  once. Use `--resource NAME` to select one or more exact labels across files.
  Unrecognized names are errors, not silently free calendars.
- `--before` and `--after` buffer each booking. `--ignore-tentative` changes
  the default conservative policy. Durations accept `90`, `90m`, `1h`, `1h30m`.
- Intervals stay within **one local day**. Use two-digit `HH:MM` and half-open
  ranges; `24:00` is a valid end. Split overnight work into separate days.
- `--format text|json|csv` controls result format (`explain`: text/JSON only).
  No results is normally success: empty text, `[]`, or a header-only CSV.
  `--require-match` on `free`, `slots` or `rooms` returns status `3` instead.
  Status `1` means malformed calendar data; `2` means bad arguments, encoding,
  unknown resource or unreadable input. Diagnostics use stderr.

See [Calendar contract and scheduling math](slot-finder-calendar-guide.md) for import details, boundary rules and ranking.

### Find a whole-meeting room quorum

[Walk through the handover and verify the twelve-chapter delivery](slot-finder-quorum-guide.md).

`quorum --at-least N` lists grid starts where **the same N or more rooms** remain free for the entire meeting. It names all eligible rooms, not just the first N. Two rooms free for alternating halves cannot host one uninterrupted meeting. Candidates are alternatives, not reservations. All windows, resource filters, booking statuses and buffers have the same meaning as for `rooms`.

```sh
./slot-finder quorum --calendar examples/slot-finder-morning-bookings.csv \
  --window 09:00-12:00 --duration 30m --step 10m --at-least 2 --format json
```

The [start-range sweep](slotfind/slot_finder_quorum.py) changes membership only at grid boundaries. CSV encodes the room list as a JSON array in one field so commas in names are unambiguous.

Try the [room quorum clinic](examples/quorum/) for reproducible calendars, worked counterexamples and independently checked start/room identities.

`python3 -m slotfind.slot_finder_quorum_lab compare Q03-0402 Q03-0406` holds the calendar, 16-minute meeting and two-room threshold fixed and changes the turnaround policy. A lost start is different from a start that still works with fewer room choices; the report lists both separately.

`python3 -m slotfind.slot_finder_quorum_lab at Q01-0434 09:00` explains an *omitted* start. Two rooms are free at every minute but only Cedar stays free for the full hour. The command distinguishes an actual room shortage, a handover, an off-grid start and a request outside work hours.

For an offline handout, run `python3 -m slotfind.slot_finder_quorum_lab sheet Q01-0434 > handover.html`. Open the file locally or print it. It contains the checked alternatives, a minute-by-minute handover witness if one exists, and the fictional raw bookings. It has no scripts, external fonts or account data.

For `quorum`, `--near HH:MM` ranks eligible starts by distance (earlier first at ties); `--non-overlap` instead packs a single chronological track. `--limit N` is applied **after** either operation. Each result keeps its own eligible room list; packing does not allocate individual rooms or optimize simultaneous sessions.

### Allocate simultaneous sessions, not just free rooms

[Start with the three-room walkthrough](slot-finder-allocation-guide.md). It shows when giving away one eligible room can cost a whole session, how to explain a shortage and how to check a shared plan.

`./slot-finder allocate 09:30-10:00 --brief examples/slot-finder-allocation-demo.json --require-all` gives the open table **Booth** and reserves **Annex** for the slides session in this hypothetical plan. Giving the open table its first eligible room would strand the slides. Every placed session has a distinct room meeting all its needs for the whole interval. The command maximizes the number placed, then selects a stable answer in sorted session and room order (an unplaced session sorts last). It does not make reservations. `--require-all` returns 3 for a valid partial result, not for a malformed brief.

The [room assignment workbook](examples/allocation/) contains fictional venue briefs, named worked allocations and independently reproduced shortage certificates.

`python3 -m slotfind.slot_finder_assignment_lab why A01-0081 Briefing Annex` shows why a room can be eligible but **not selected**. It also names actual booking conflicts, effective buffers, missing seats and missing amenities when an edge is absent.

`python3 -m slotfind.slot_finder_assignment_lab options A01-0081` asks which room choices are compatible with a **maximum** number seated. A room may meet a session's needs yet be absent from every optimal assignment for that session. Per-session options are alternatives; they cannot necessarily be combined.

`allocate ... --format csv` emits one row **per requested session**, including those not placed. `eligible_json` is a JSON array inside the CSV field so commas or quotes in room names are unambiguous. For the joint shortage witness, use the default JSON format. `--require-all` has identical status semantics in either format.

`python3 -m slotfind.slot_finder_assignment_lab export A01-0081 NEW_DIRECTORY` writes the **actual materialized** room and session brief plus `manifest.json`. The latter contains a checksum, JSON result, exit status and argument array for the known local `slot-finder` launcher. It is not a shell script. An existing directory is refused; a failed write can leave an incomplete new directory.

`python3 -m slotfind.slot_finder_assignment_lab outage A01-0081 Annex` closes one fictional room, then optimizes the entire sitting again. `lost_places` measures capacity, while `changed_assignments` identifies individual moves. The original brief is untouched; changed canonical choices are not necessarily forced moves in every optimum.

`python3 -m slotfind.slot_finder_assignment_lab greedy A01-0081` demonstrates the first-fit trap. An alternating path takes an eligible occupied room, moves its current session, and ends at a free room. Applying the **whole** path adds exactly one placement. It is not a sequence of actual calendar writes and one improvement need not yet reach the maximum.

`python3 -m slotfind.slot_finder_assignment_lab sheet A01-0081 > seating.html` makes a printable, offline view of the full assignment and any jointly constrained session group. It contains no JavaScript, external images, account links or reservation controls.

`python3 -m slotfind.slot_finder_assignment_lab receipt A01-0081 > placement.json`, then `python3 -m slotfind.slot_finder_assignment_lab verify placement.json`, reproduces the case digest, exact brief, arguments, assignment digest and shortage witness. Only the case ID is resolved locally; no path or command inside a receipt is followed. Reproduction is not proof of identity or a reservation.

`python3 -m slotfind.slot_finder_assignment_lab packet A01-0081 room-plan.zip` writes seven data files to a **new** ZIP. Open `seating.html` offline; read `roster.csv` for all sessions or `brief.json` for the input. The receipt can be reproduced in a clean checkout. The archive has fixed metadata, so the same case and exporter give identical bytes.

`python3 -m slotfind.slot_finder_assignment_lab inspect A01-0081 room-plan.zip` checks all seven files against **the specified case**. It neither extracts files nor follows paths or commands inside an archive. A matching checksum list alone would not prove that the brief and result agree; inspection reproduces both.
