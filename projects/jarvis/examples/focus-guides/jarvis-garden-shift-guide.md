# Garden shift · a Jarvis focus exercise

**Which jobs fit before the shade moves across the planting bed?** An estimate overrun affects feasibility even if the priority order stays unchanged.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j16-garden-shift-listed/) | J16-0440 | Test the drip line → Count seed packets → Wash planting trays | 9 | 29 | 1 |
| [overrun](../focus-lab/j17-garden-shift-overrun/) | J17-0440 | Plant shade seedlings → Count seed packets | 8 | 28 | 1 |
| [handoff](../focus-lab/j18-garden-shift-handoff/) | J18-0440 | Test the drip line → Count seed packets | 8 | 20 | 1 |
| [walk-in](../focus-lab/j19-garden-shift-walk-in/) | J19-0440 | Stake a young vine → Test the drip line → Count seed packets | 11 | 30 | 1 |
| [rush](../focus-lab/j20-garden-shift-rush/) | J20-0440 | Test the drip line → Count seed packets → Wash planting trays | 9 | 29 | 1 |

## A worked decision: J16-0253

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Plant shade seedlings | 21m | high | 22m | open |
| T02 | Amend the raised bed | 18m | normal | 57m | open |
| T03 | Count seed packets | 7m | low | — | open |
| T04 | Test the drip line | 13m | high | 35m | open |
| T05 | Wash planting trays | 9m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Plant shade seedlings**: 5 points in 21 minutes. The optimum selects **Test the drip line → Count seed packets**: 6 points in 20 minutes. Independent subset search found 9 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 1 | 7 | Count seed packets |
| 15m | 5 | 13 | Test the drip line |
| 22m | 6 | 20 | Test the drip line → Count seed packets |
| 30m | 7 | 29 | Test the drip line → Count seed packets → Wash planting trays |
| 45m | 11 | 41 | Plant shade seedlings → Test the drip line → Count seed packets |
| 60m | 14 | 59 | Plant shade seedlings → Test the drip line → Amend the raised bed → Count seed packets |
| 90m | 15 | 68 | Plant shade seedlings → Test the drip line → Amend the raised bed → Count seed packets → Wash planting trays |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J16-0253
node jarvis-lab.mjs frontier J16-0253
node jarvis-lab.mjs sheet J16-0253 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 6 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1760. Distinct inputs do not imply distinct answers.
