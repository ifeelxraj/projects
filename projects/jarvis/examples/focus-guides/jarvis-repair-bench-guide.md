# Repair bench · a Jarvis focus exercise

**Can a bench technician finish the inspection before pickup?** An earlier cutoff can make a job impossible even when the block has unused time. More free time after the cutoff does not fix that.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j41-repair-bench-listed/) | J41-0440 | Check the cable run → Index replacement parts → Return bench tools | 9 | 29 | 1 |
| [overrun](../focus-lab/j42-repair-bench-overrun/) | J42-0440 | Inspect the bicycle hub → Index replacement parts | 8 | 26 | 1 |
| [handoff](../focus-lab/j43-repair-bench-handoff/) | J43-0440 | Check the cable run → Index replacement parts | 8 | 23 | 1 |
| [walk-in](../focus-lab/j44-repair-bench-walk-in/) | J44-0440 | Check the cable run → Index replacement parts → Return bench tools | 9 | 29 | 1 |
| [rush](../focus-lab/j45-repair-bench-rush/) | J45-0440 | Check the cable run → Index replacement parts → Return bench tools | 9 | 29 | 1 |

## A worked decision: J41-0271

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Inspect the bicycle hub | 19m | high | 23m | open |
| T02 | Adjust the test wheel | 17m | normal | 54m | open |
| T03 | Index replacement parts | 7m | low | — | open |
| T04 | Check the cable run | 16m | high | 42m | open |
| T05 | Return bench tools | 6m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Inspect the bicycle hub**: 5 points in 19 minutes. The optimum selects **Check the cable run → Return bench tools**: 6 points in 22 minutes. Independent subset search found 8 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 1 | 6 | Return bench tools |
| 15m | 2 | 13 | Index replacement parts → Return bench tools |
| 22m | 6 | 22 | Check the cable run → Return bench tools |
| 30m | 7 | 29 | Check the cable run → Index replacement parts → Return bench tools |
| 45m | 11 | 41 | Inspect the bicycle hub → Check the cable run → Return bench tools |
| 60m | 14 | 58 | Inspect the bicycle hub → Check the cable run → Adjust the test wheel → Return bench tools |
| 90m | 15 | 65 | Inspect the bicycle hub → Check the cable run → Adjust the test wheel → Index replacement parts → Return bench tools |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J41-0271
node jarvis-lab.mjs frontier J41-0271
node jarvis-lab.mjs sheet J41-0271 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 970. Distinct inputs do not imply distinct answers.
