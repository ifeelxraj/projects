# Decision fieldbooks: find a case, its answer and its source commit

**24,960 generated, individually checked practice records — not 24,960 hand-written features, real trades or distinct apps.** Each original case commit contributes one new input/expected-result record. Eighty records share each compact JSONL shard (78 shards per project). The four original apps remain separate and usable. All prices and households are fictional.

| Folder and stored records | Coverage and independent check | Try this ID |
| --- | --- | --- |
| [Finance / practice](../finance/practice/) | 4 households × 2 horizons × 5 spending caps × 12 shock dates × 13 shock sizes. An exact recurrent ledger checks the proposed constant cut **and one paisa below it**. The end goal must survive through the last month. | `F-0504`: monthly minimum ₹9,883.34, bound by the month-three shock. |
| [Stock market / practice](../stock-market/practice/) | 8 symbols × 3 sessions × 26 clocks × 2 directions × 5 distances. Compare alert execution against scanning all revealed one-minute lows, highs and closes. | `M-0001`: the ₹1,335.35 upside alert really fired and then reversed. |
| [Trading terminal / practice](practice/) | 8 symbols × 3 sessions × 26 clocks × 2 sides × 5 ticket designs. Independently cap cumulative executable depth and reconcile cash/share reservations. The teaching snapshots explicitly start with ₹30 lakh or 2,000 available shares. | `T-0005`: 239-share DAY buy; 237 execute, 2 rest, ₹2,671.40 reserved. |
| [Free demo account / practice](../free-demo-account/practice/) | 8 symbols × 3 sessions × 13 starts × 5 lot pairs × 4 exit fractions. Integer-rational sale proceeds, retained cost and fees are independently reconciled against the paper exchange. | `A-0002`: two shares sold, **−₹2.75 realised**, five shares still held. |

**Browser:** start the original server, visit `/practice/?case=T-0005`, or use the practice link on any of the four desks. Inspect the evidence, answer, reveal the working, export the evidence CSV, or pin up to eight cases for one printable packet. Pins and last-attempt outcomes live in tab memory unless you opt into browser storage. Reviewing a case never reads an account key or posts a trade. `F-…` can propose a planner draft; applying or saving it is a separate action.

**Without a server:** extract **Tapehouse-paper-exchange** from Project checks and open `Open-Fieldbooks.html`. All four full offline books live inside the four project folders; each decompresses only one 80-record chapter at a time in a modern browser. No remote quotes, login or service worker. For the persistent simulator instead, run `node start-tapehouse.mjs` as described in `START-HERE.txt`.

From the repository root (Node 22.13+):

```sh
node projects/trading-terminal/trading_terminal_practice_cli.mjs list
node projects/trading-terminal/trading_terminal_practice_cli.mjs show A-0002
node projects/trading-terminal/trading_terminal_practice_cli.mjs grade A-0002 -2.75 --json
make tapehouse-fieldbooks                         # regenerate, independently verify, byte-compare
node tools/projects_tapehouse_books.mjs write build/new-case-tree  # new directory only
```

The canonical ordered-shard SHA-256 for this edition is `86c36ee91b73537ec49655e2d718414bc8896ccbab139e67611d5b2b9401999d` (6,663,933 UTF-8 bytes of case material). The solver, generator and independent checker for each book are in that project’s own folder. The HTTP reader loads bounded shards on demand and never exposes the pre-scored record in a blind question.

**Count real Git commits, not the PR viewer’s truncated page list.** On a full clone, run `python3 tools/projects_tapehouse_history.py <delivery-head> --expect-originals 25000`. The audit reads each parent, tree, byline, change summary, case ID and added JSON line from Git. `32cc4975874a33e304952125c56160fe9cd16cc8` is the exclusive start for all of Tapehouse; `cdc7ff7a7c081e53cc411f844f53f0bf14008f7c` is the exclusive start for the follow-up. A merge commit, a push event and an indexed personal commit contribution are different things. Only the profile API establishes the last measure.
