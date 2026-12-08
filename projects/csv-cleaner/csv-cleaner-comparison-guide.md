# Did the export change, or did its rows just move?

A receiving slip has two entries for line A and one for line B. The next export has the same three lines in a different order, but two grades now read `inspect`. Matching “row 1” to “row 1” would tell a story the files cannot support. Instead, CSV Cleaner matches **identical occurrences under a key**, then shows what is left on each side.

## Follow one slip

From `projects/csv-cleaner`, with Python 3.9+ and no account or network:

```sh
python3 -m csvclean.csv_cleaner_compare_lab export C01-0709 slip-files
./csv-cleaner compare slip-files/before.csv slip-files/after.csv --key slip --details 3
python3 -m csvclean.csv_cleaner_compare_lab key C01-0709 DOCK-17
```

Across the two files, **2 copies match, 2 occur only before and 2 only after**. Under `DOCK-17` one copy cancels. The remaining two before and two after are reported as **unpaired**. `key` shows the fictional raw data records; it does not claim they are revision pairs. Source record numbers are not physical line numbers: quoted text can contain a newline.

To share this example, run `python3 -m csvclean.csv_cleaner_compare_lab packet C01-0709 slip.zip`. Extract the ZIP into a new directory and open `comparison.html` to read or print it offline. It also contains the two inputs, the exact CLI argument list, a replay receipt and a checksum inventory. Run `python3 -m csvclean.csv_cleaner_compare_lab verify PATH/receipt.json` from this project to reproduce the receipt. Checksums and replay attest to agreement with this workbook, **not** to the identity of a sender.

## Try changing the question

| Question | Try with `python3 -m csvclean.csv_cleaner_compare_lab show ID` |
| --- | --- |
| Can a totals view hide a swap? | `C02-0641` (ticket + state): all six copies cancel. `C02-0649` (ticket/bin + state/pallets): four cancel and each bin on `TR-08` shows a different state. Neither answer is wrong; one projection ignores the bin. |
| Can key spelling be normalized without changing the payload? | `C03-0463`: the composite counter/station key is trimmed, NFC-normalized and case-folded. All four copies match, with the value fields still compared literally. Use this only when the source contract permits it. |
| Are `007` and `7` the same batch? | `C05-0453`: three copies match; one is left under `007` and one added under `7`. Even the folding mode does not coerce numbers. |

With your own files, specify `--before-delimiter` and `--after-delimiter` if they are not comma-separated. Repeat `--key` for a composite identifier; repeat `--value` to select only the comparable columns. If no values are specified, both files must have the same set of column names. Keys cannot be blank. Use `--require-unique` only for sources promising one row per normalized key: legitimate repeated keys are accepted by default.

The summary includes counts, not cell values. `--kind unpaired --details 5` deliberately exposes the normalized residual cells for up to five such keys; summary and exit status still cover the whole comparison. `--fail-on-change` exits **3** for a valid but unequal comparison, not for a parse or I/O failure. Use a new path with `-o` instead of redirecting onto either input. The live-file command never uploads a file; unlike streaming cleaning, it stores distinct key/payload combinations in memory.

## Reproduce the workbook and its delivery

- [Chapter shelf and case vocabulary](examples/reconcile/): 26 handwritten fictional ledgers × 15 edits × 4 delivery patterns × 4 projections × 4 policies = **24,960 checked cases**. These are generated regression tests, not 24,960 separate features or real customer transactions.
- `make test` in this project regenerates every case and runs unit tests. `python3 -m csvclean.csv_cleaner_compare_lab check C02` checks one chapter. The engine reads actual CSV; a separate sorted-list calculation consumes logical cells **before** serialization. They must agree on every key, residual tuple and copy count.
- `python3 tools/projects_csv_cleaner_roundtrip.py --keep checked-packets` from the repository root replays 1,560 file pairs through the real argument parser and extracts and verifies all 26 worked packets. Use `--chapter C01` for a quick run; omit `--keep` to leave no output.
- The history audit below uses local, full Git history. Run from the repository root. The command locates the handoff commit in the fetched default branch. That is the second parent of the final comparison merge, not a later `main` tip. The 250 earlier nightly originals and the GitHub merge commits are excluded. The checker validates nonempty single-parent changes, bylines/disclosures, unique append-only records, and final shard blobs. This measures history, not GitHub profile credit.

```sh
LAST_ORIGINAL=$(git log -1 --no-merges --format=%H --fixed-strings \
  --grep='docs(csv-cleaner): teach the receiving-slip comparison and hand off its verified 26-chapter release' origin/main)
python3 tools/projects_csv_cleaner_compare_history.py \
  4a46496083bd700c0989c2c4eb216a888c15b1d3 "$LAST_ORIGINAL" \
  --day 2026-12-08 --offset +05:30 --complete --expect-originals 25000
```
