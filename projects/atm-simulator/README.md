# ATM simulator

Practice a cash withdrawal, make a deposit, then reconcile both against a
mini-statement. Everything is local to one process: no bank connection, real
money, files of account data, or SMS recovery. **Use a made-up PIN.** Input is
visible as you type; this is a classroom simulation, not an authentication system.

## Where to start reading

Start with the [terminal menu](src/atm_simulator_session.cpp) if you want to see
what a customer can do. Follow a withdrawal into the account file to see why
it succeeds or is declined.

| File | What it does |
| --- | --- |
| [atm_simulator_main.cpp](src/atm_simulator_main.cpp) | Starts the program and sets the opening balance and optional cash limit. |
| [atm_simulator_session.cpp](src/atm_simulator_session.cpp) | Runs sign-in, the menu and the prompts. The [matching header](src/atm_simulator_session.hpp) declares how to start a session. |
| [atm_simulator_account.hpp](include/atm/atm_simulator_account.hpp) | Changes the balance and remembers the last ten successful transactions. |
| [atm_simulator_money.hpp](include/atm/atm_simulator_money.hpp) | Reads and prints amounts in exact cents. |
| [atm_simulator_pin.hpp](include/atm/atm_simulator_pin.hpp) | Checks that a demo PIN has four digits. |
| [atm-simulator-mini-statement.in](examples/atm-simulator-mini-statement.in) | Sample keystrokes for `make demo`, not program code. |

The [tests](tests/) check the feature named after `test_atm_simulator_` in each
filename. You do not need to open them to run the simulator.

## Build and run

You need GNU Make and a C++17 compiler. From the repository root:

```sh
cd projects/atm-simulator
make
./build/atm
```

Choose a four-digit demo PIN, including any leading zeroes, then sign in with
the same PIN. The default opening balance is `10000.00` in fictional units.

```sh
./build/atm --help
./build/atm --opening-balance 25.00 --cash-limit 7.00
```

`--opening-balance` can be zero. `--cash-limit` optionally caps **total** cash
withdrawn in this run, not the size of each withdrawal. Depositing money or
locking and unlocking does not restore that allowance. Omit the option for no cap.

## At the terminal

| Key | Action |
| --- | --- |
| `1` | Check the balance and, if configured, the remaining cash allowance. |
| `2` | Withdraw. Both funds and allowance must cover the amount. |
| `3` | Change PIN. Supply the current PIN and confirm a different four-digit one. |
| `4` | Deposit into the account. |
| `5` | Show up to ten successful movements, newest first, with the balance after each. If older entries were dropped, their closing balance is carried forward. |
| `6` | Lock the terminal. Sign in to the same account without losing its state. |
| `0` | Exit and discard the account, PIN and statement. |

Amounts are integer cents internally. Enter `8`, `8.5`, or `8.50`, **not**
`.50`, `1,000`, a signed value, or a value that needs rounding. The largest
representable balance is `184467440737095516.15`. Deposits and withdrawals must
be positive. A declined action changes neither balances nor history. A blank
line at an amount or change-PIN prompt cancels that action.

EOF exits cleanly, including halfway through an entry. For scripts, exit `0`
means normal exit, help or EOF; `1` means three sign-in attempts failed;
`2` means invalid startup arguments (diagnostic on stderr).

## Replay a session

`make demo` feeds [a sample input stream](examples/atm-simulator-mini-statement.in) to the
binary. It starts at `25.00`, deposits `2.75`, withdraws `5.20`, locks, then
signs back in to display these statement rows:

```text
Withdrawal -5.20 | balance 22.55
Deposit +2.75 | balance 27.75
```

The balance is `22.55`, with `1.80` left of the original `7.00` cash allowance.

## Verify changes

```sh
make test         # C++ unit suites + Python 3 end-to-end tests; no packages needed
make test-ubsan   # same checks with the compiler's undefined-behavior sanitizer
make clean        # remove this project's build/ directory
```

## Quote a physical note mix

[Follow the 600-cent walkthrough](atm-simulator-payout-guide.md) for a worked greedy trap, queue reordering and a printable case kit.

The optional `./atm-simulator-payout 600 --cassette 400:2 --cassette 300:3 --cassette 100:4` command asks for **600 cents** from a classroom drawer with two 400-cent, three 300-cent and four 100-cent notes. It finds two 300-cent notes instead of greedily taking three notes (400 + 100 + 100). This Python 3 tool neither signs in nor changes the C++ account. All values are fictional; use integer cents, **not** decimal currency strings.

The result lists face values in descending order. `quote.use` and `quote.left` follow that order. `--max-notes` limits the entire payout. `exact_plans` counts distinct note **mixes**, not permutations, before the limit; `eligible_plans` applies it. `--require-ready` returns status 3 for a valid refusal, 0 for a ready quote and 2 for usage errors. Inventory stays unchanged on a refusal.

The [cash drawer workbook](examples/payout/) has worked fictional payouts and independently checked inventory scenarios.

Use `python3 -m payout.atm_simulator_payout_lab compare P02-0001` to hold the drawer and amount fixed and compare all four objectives. `distinct_choices` counts different dispensable note vectors, not policy names. Preferences cannot override the cap.

`--hold 100:2` sets a hard physical floor: two 100-cent notes cannot be dispensed. Repeat for distinct existing faces. Unlike `reserve-small`, a hold may make a payout impossible. With holds, `spendable` is the opening stock minus protected notes; `quote.left` includes all notes physically left, even protected ones. Refusals leave the full opening stock intact.

Try `python3 -m payout.atm_simulator_payout_queue 600 350 500 --cassette 400:1 --cassette 300:2 --cassette 100:2`. Each ready quote uses the remaining notes for the next request. The middle request cannot be assembled and consumes nothing. This is an in-memory queue, not an account withdrawal or persistent reservation. `paid_cents` reconciles the opening and closing value.

With `--compare-reversed`, the queue runs a second time from the **same opening drawer**, not from the first run's leftovers. `changed_request_numbers` compares outcome reasons by original one-based position even when amounts repeat. Reversing a queue is a counterfactual, not advice to reorder customers.

`python3 -m payout.atm_simulator_payout_lab near P07-0002` looks on both sides of a request. Each neighbor must be positive, strictly different, and payable from the same starting stock under the original note cap. A missing side is `null`. Showing a neighbor never changes the requested amount or dispenses it.

Print a case with `python3 -m payout.atm_simulator_payout_lab sheet P01-0001 > payout.html`. Open the HTML locally. It shows opening stock, notes used, physical stock left, and why the original request was ready or refused. No scripts, servers, active account or external assets are needed.

`python3 -m payout.atm_simulator_payout_lab receipt P07-0002 > example.json` records the exact local argument list and return status, opening value, hypothetical payout, closing value and case digest. Use `python3 -m payout.atm_simulator_payout_lab verify example.json` to recompute the complete receipt. `verify` never executes the supplied arguments or treats a digest as proof of who created the file.

From the repository root, `python3 tools/projects_atm_simulator_roundtrip.py --chapter P01` tests the public CLI's arguments, evidence and exit codes for every stock-state/request combination in that drawer. It separately runs its worked case through the standalone launcher. Omit `--chapter` to cover all published drawers.

`python3 -m payout.atm_simulator_payout_lab kit P01-0001 NEW.zip` bundles the printable sheet, exact case, policy comparison, strictly neighboring amounts, receipt, reading notes and checksums. It needs a new filename on a filesystem supporting hard links. Extract the ZIP and open `payout.html` without Python or a server; reproducing the numbers requires the matching checkout.

`python3 -m payout.atm_simulator_payout_lab relations` checks the records **against one another** as well as individual cash conservation: a tighter note cap cannot add eligible mixes, an already eligible optimum must remain optimal, and adding stock cannot destroy an old mix or increase the true minimum note count. Supply `P01` to check just one chapter. This complements, not replaces, per-case solver replay.
