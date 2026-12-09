# Launch review · a Jarvis focus exercise

**Can the review notes reach the handoff without losing two quick checks?** The sign-off cutoff and the editable layout estimate belong to different tasks. Moving one does not buy more time for the other.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j01-launch-review-listed/) | J01-0440 | Sign off hero copy → Proof the changelog → File review notes | 9 | 30 | 1 |
| [overrun](../focus-lab/j02-launch-review-overrun/) | J02-0440 | Sign off hero copy → Proof the changelog → File review notes | 9 | 30 | 1 |
| [handoff](../focus-lab/j03-launch-review-handoff/) | J03-0440 | Sign off hero copy → Proof the changelog | 8 | 23 | 1 |
| [walk-in](../focus-lab/j04-launch-review-walk-in/) | J04-0440 | Sign off hero copy → Proof the changelog → File review notes | 9 | 30 | 1 |
| [rush](../focus-lab/j05-launch-review-rush/) | J05-0440 | Sign off hero copy → Proof the changelog → File review notes | 9 | 30 | 1 |

## A worked decision: J01-0398

Budget: **30 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Sign off hero copy | 14m | high | 16m | open |
| T02 | Check compact layout | 15m | normal | 53m | open |
| T03 | Proof the changelog | 9m | normal | — | open |
| T04 | Run the keyboard pass | 17m | high | 41m | open |
| T05 | File review notes | 7m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Sign off hero copy → Check compact layout**: 8 points in 29 minutes. The optimum selects **Sign off hero copy → Proof the changelog → File review notes**: 9 points in 30 minutes. Independent subset search found 15 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 9 | Proof the changelog |
| 15m | 5 | 14 | Sign off hero copy |
| 22m | 6 | 21 | Sign off hero copy → File review notes |
| 30m | 9 | 30 | Sign off hero copy → Proof the changelog → File review notes |
| 45m | 13 | 40 | Sign off hero copy → Run the keyboard pass → Proof the changelog |
| 60m | 16 | 55 | Sign off hero copy → Run the keyboard pass → Check compact layout → Proof the changelog |
| 90m | 17 | 62 | Sign off hero copy → Run the keyboard pass → Check compact layout → Proof the changelog → File review notes |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J01-0398
node jarvis-lab.mjs frontier J01-0398
node jarvis-lab.mjs sheet J01-0398 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 476. Distinct inputs do not imply distinct answers.
