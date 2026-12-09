# Photo desk · a Jarvis focus exercise

**What gets delivered before the contact-sheet review?** Compare a tight and a relaxed cutoff at the same horizon. The difference is deadline pressure, not a new priority.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j46-photo-desk-listed/) | J46-0440 | Select cover frames → Tag reference frames → Write caption notes | 11 | 30 | 1 |
| [overrun](../focus-lab/j47-photo-desk-overrun/) | J47-0440 | Select cover frames → Tag reference frames → Write caption notes | 11 | 30 | 1 |
| [handoff](../focus-lab/j48-photo-desk-handoff/) | J48-0440 | Select cover frames → Check print cropping | 10 | 27 | 1 |
| [walk-in](../focus-lab/j49-photo-desk-walk-in/) | J49-0440 | Select cover frames → Tag reference frames → Write caption notes | 11 | 30 | 1 |
| [rush](../focus-lab/j50-photo-desk-rush/) | J50-0440 | Select cover frames → Tag reference frames → Write caption notes | 11 | 30 | 1 |

## A worked decision: J46-0398

Budget: **30 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Select cover frames | 13m | high | 15m | open |
| T02 | Balance the indoor set | 24m | normal | 70m | open |
| T03 | Tag reference frames | 8m | normal | — | open |
| T04 | Check print cropping | 14m | high | 36m | open |
| T05 | Write caption notes | 9m | normal | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Select cover frames → Check print cropping**: 10 points in 27 minutes. The optimum selects **Select cover frames → Tag reference frames → Write caption notes**: 11 points in 30 minutes. Independent subset search found 13 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 8 | Tag reference frames |
| 15m | 5 | 13 | Select cover frames |
| 22m | 8 | 21 | Select cover frames → Tag reference frames |
| 30m | 11 | 30 | Select cover frames → Tag reference frames → Write caption notes |
| 45m | 16 | 44 | Select cover frames → Check print cropping → Tag reference frames → Write caption notes |
| 60m | 16 | 44 | Select cover frames → Check print cropping → Tag reference frames → Write caption notes |
| 90m | 19 | 68 | Select cover frames → Check print cropping → Balance the indoor set → Tag reference frames → Write caption notes |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J46-0398
node jarvis-lab.mjs frontier J46-0398
node jarvis-lab.mjs sheet J46-0398 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 565. Distinct inputs do not imply distinct answers.
