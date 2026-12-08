# How many notes make an exact payout?

A fair opens a fictional drawer with two 400-cent notes, three 300-cent notes and four 100-cent notes. A visitor asks for **600 cents**. Taking the largest note first uses three notes: 400 + 100 + 100. Taking **300 + 300** uses only two. With a two-note envelope the greedy approach would falsely refuse a payable request.

## Reproduce the decision

From `projects/atm-simulator` (Python 3.9+, standard library, no account or install):

```sh
./atm-simulator-payout 600 --cassette 400:2 --cassette 300:3 --cassette 100:4 --max-notes 2
python3 -m payout.atm_simulator_payout_lab show P01-0001
python3 -m payout.atm_simulator_payout_lab compare P02-0001
```

The opening value is **2,100 cents**. At 600 cents there are **three** exact mixes: 300 + 300; 400 + 100 + 100; 300 + 100 + 100 + 100. Only the first fits the two-note cap. `use: [0,2,0]` leaves `[2,1,4]`, worth **1,500 cents**. With `--max-notes 1` the outcome is `note-limit`: zero notes used, still 2,100 cents on hand. `P01-0001` is the same amount **without** a cap; `P01-0002` has the two-note cap.

`--policy fewest-large` minimizes the total number of notes, then favors larger faces. `fewest-small` uses the opposite tie-break. `reserve-large` and `reserve-small` **prefer** to leave the largest or smallest face alone, then minimize count, then prefer larger faces. They do not forbid touching a cassette. For a hard reserve, use `--hold FACE:COUNT`; held notes stay in physical stock, but cannot fund a quote.

## Read a refusal before offering an alternative

| Outcome | What it means |
| --- | --- |
| `short-stock` | Available value, after any hard hold, is below the request. |
| `no-exact-mix` | Enough value exists, but not in a combination that makes the precise amount. |
| `note-limit` | At least one exact mix exists, but all exceed the cap. |
| `ready` | An exact, eligible vector was selected; this is still just a quote. |

`python3 -m payout.atm_simulator_payout_lab near P07-0002` returns the closest **strictly** smaller and larger positive payable amounts. Both start from the original stock. Neither is substituted for the request. `--require-ready` on the public quote command returns status **3** for a valid refusal, **0** for a valid ready quote, and **2** for bad input. Enter integer cents, not decimal currency strings. This compact classroom solver accepts one to four distinct positive faces and at most twelve notes per cassette.

## What changes in a queue?

```sh
python3 -m payout.atm_simulator_payout_queue 200 100 500 \
  --cassette 400:1 --cassette 300:2 --cassette 100:2 --compare-reversed
```

Serving 200 first spends both 100-cent notes. Neither 100 nor 500 can then be made. Running the reverse order from a **fresh copy** of the same drawer serves 500 and 100. The result tracks original request positions even for equal amounts. This exercise is not a recommendation about queue priority. It never touches the C++ terminal's account, credentials or history.

## Take a worked exercise offline

```sh
python3 -m payout.atm_simulator_payout_lab kit P01-0001 drawer.zip
# Extract into a new directory. Open payout.html locally, or print it.
python3 -m payout.atm_simulator_payout_lab verify PATH/receipt.json
```

The kit includes the checked case, policy comparison, neighbors, receipt, sheet and checksums. Use a new filename; existing kits are never replaced. The receipt verifier reconstructs only a known local case; it does not execute strings in the receipt. Verification establishes reproduction, not who made or signed a document.

## Validate the collection

- The [drawer shelf](examples/payout/) has 32 fictional inventories, each with 13 requests × 9 stock variants × 4 policies × 2 caps. These are **29,952 generated regression cases**, not 29,952 hand-written features.
- `make test` in this project regenerates case evidence. The production algorithm joins partial-inventory tables, while the reference enumerates entire dispense vectors and narrows candidates by objective. They agree on all mix counts, shortest lengths, selected notes and leftovers. `python3 -m payout.atm_simulator_payout_lab relations` independently checks how outcomes change under a cap or refill.
- From the repository root, `python3 tools/projects_atm_simulator_roundtrip.py` exercises 3,744 public CLI requests and all 32 worked cases through the launcher. Add `--chapter P01` for a shorter run.
- The Git audit below needs a full fetched history. It checks actual nonempty, single-parent commits, numeric input uniqueness, the bytes appended to each shard, physical cash conservation and final Git tree contents. The second parent of the final unsquashed merge is the last original. No previous delivery or merge commit is counted.

```sh
LAST_ORIGINAL=$(git log -1 --no-merges --format=%H --fixed-strings \
  --grep='docs(atm-simulator): hand off the verified payout workbook and its exact-change walkthrough' origin/main)
python3 tools/projects_atm_simulator_history.py \
  3350ebfb219c6449a7229cdd16e37aac561bec46 "$LAST_ORIGINAL" \
  --complete --expect-originals 30000
```
