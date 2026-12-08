# Three sessions, three rooms, and a first choice that doesn't work

From `projects/slot-finder`, run `python3 -m slotfind.slot_finder_assignment_lab greedy A01-0081`. At 09:00–09:30, **Briefing** can use Annex, Booth or Cove. **Film** needs Annex; **Wash** needs Cove. If Briefing takes the first room alphabetically, Film goes unplaced. Instead move Briefing to **Booth** and give **Annex** to Film. The three sessions now fit at the same time. No reservation was made.

| What do you want to know? | Try after `python3 -m slotfind.slot_finder_assignment_lab` |
| --- | --- |
| Which rooms and sessions are involved? | `show A01-0081` |
| Why wasn't Briefing given Annex? | `why A01-0081 Briefing Annex` |
| Could Briefing take Annex in any plan that seats three? | `options A01-0081` |
| What happens if Annex closes? | `outage A01-0081 Annex` |
| What if Briefing needs five more seats? | `show A01-0085` |
| Can I print or share a reproducible explanation? | `sheet A01-0085` or `packet A01-0085 room-plan.zip` |

In **A01-0085** all three parties can only use Annex and Cove **between them**. A different tie-break might seat Film instead of Briefing, but it cannot seat three sessions in two rooms. This subset and its room choices form a *shortage certificate*. In general, an allocation of *k* sessions proves at least *k* fit; a group with *d* fewer rooms than sessions proves at least *d* cannot fit. Together, when *k + d* equals the requested count, those facts prove the maximum.

## Use a brief of your own

```sh
./slot-finder allocate 09:30-10:00 --brief examples/slot-finder-allocation-demo.json --require-all
./slot-finder allocate 09:30-10:00 --brief examples/slot-finder-allocation-demo.json --format csv
```

Start with the [example brief](examples/slot-finder-allocation-demo.json). Put the venue's work windows, each room's seats, amenities and bookings, and each session's party size and required amenities in one local JSON document. A room has to fit the **whole** half-open interval; adjacent windows may join but a gap cannot be bridged. All sessions run concurrently; one room cannot be split or used twice. `strict` counts tentative bookings; `confirmed` ignores them; `setup` and `reset` add five minutes before or eight after an active booking. No time zones or dates within a brief; clocks are local minutes in one day. The command accepts up to 32 rooms and 32 sessions. It maximizes the **number of sessions**, not total people or utilization; the stable name-based tie-break is not a fairness or priority rule.

Default JSON gives the full result even for a valid shortage. With `--require-all`, exit **0** means complete and **3** means some did not fit. An invalid brief or unreadable file is an error, not a shortage. `--format csv` includes **every** session, `status`, a possibly empty assigned room, and the `eligible_json` list. When importing third-party labels into a spreadsheet, import the text columns as text. No service, account or network is involved.

## Inspect what you send

```sh
python3 -m slotfind.slot_finder_assignment_lab packet A01-0085 room-plan.zip
python3 -m slotfind.slot_finder_assignment_lab inspect A01-0085 room-plan.zip
```

The first command requires a **new** output path. The second independently reproduces the case you selected and compares all seven members without extracting them. To read your own packet, open `seating.html` offline, or inspect `roster.csv`, `brief.json`, `manifest.json`, `receipt.json`, `README.txt` and `SHA256SUMS`. Checksums and reproducibility are not signatures. Do not execute commands from an untrusted document. `export ID NEW_DIRECTORY` is the two-file version (brief and replay manifest); `receipt ID` and `verify FILE` work without a ZIP.

## What was checked

[17 fictional venues](examples/allocation/slot-finder-venue-catalog.json) × 3 sittings × 7 starts × 7 durations × 5 physical rosters × 4 policies = **49,980 regression queries**. A second small-scene solver checks minute coverage, enumerates assignments and independently enumerates shortage subsets. A hash of the physical scene and effective query (excluding arbitrary case IDs and labels) distinguishes inputs. Distinct inputs need not have distinct answers. The fixtures are teaching data, not human bookings or independent observations of real-world behavior.

From this project:

```sh
python3 -m slotfind.slot_finder_assignment_lab list
python3 -m slotfind.slot_finder_assignment_lab check --complete
python3 -m slotfind.slot_finder_assignment_lab relations
```

From the repository root:

```sh
python3 tools/projects_slot_finder_assignment_roundtrip.py --chapter A01
python3 tools/projects_slot_finder_assignment_history.py START_EXCLUSIVE LAST_ORIGINAL --complete --expect-originals 50000
```

For this release `START_EXCLUSIVE` is `1ea82cc989f5f835c9a99a7e826cf35ac329bcf9`; use the final allocation PR's **second parent of its merge commit** for `LAST_ORIGINAL`, not the merge itself. The read-only audit checks linear, nonempty changes, disclosed bylines, unique inputs, actual historical additions, certificate arithmetic and equality with all 714 final JSONL shard blobs. 49,980 case commits plus 20 supporting changes = 50,000 originals. The PR merges and GitHub's profile contribution counter are accounted for separately.
