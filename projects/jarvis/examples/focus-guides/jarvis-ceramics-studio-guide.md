# Ceramics studio · a Jarvis focus exercise

**What can be completed before the glazing table is needed?** The gap between horizon and used time is real slack, not a promise that an arbitrary extra task can fit before its deadline.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j76-ceramics-studio-listed/) | J76-0440 | Prepare the glaze batch → Catalog test tiles | 8 | 23 | 1 |
| [overrun](../focus-lab/j77-ceramics-studio-overrun/) | J77-0440 | Prepare the glaze batch → Catalog test tiles | 8 | 23 | 1 |
| [handoff](../focus-lab/j78-ceramics-studio-handoff/) | J78-0440 | Prepare the glaze batch → Catalog test tiles | 8 | 23 | 1 |
| [walk-in](../focus-lab/j79-ceramics-studio-walk-in/) | J79-0440 | Prepare the glaze batch → Catalog test tiles | 8 | 23 | 1 |
| [rush](../focus-lab/j80-ceramics-studio-rush/) | J80-0440 | Check the drying rack → Catalog test tiles → Wash the measuring jars | 9 | 27 | 1 |

## A worked decision: J76-0272

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Prepare the glaze batch | 16m | high | 18m | open |
| T02 | Trim a set of bowls | 27m | normal | 74m | open |
| T03 | Catalog test tiles | 7m | normal | — | open |
| T04 | Check the drying rack | 11m | normal | 30m | open |
| T05 | Wash the measuring jars | 9m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Prepare the glaze batch**: 5 points in 16 minutes. The optimum selects **Check the drying rack → Catalog test tiles**: 6 points in 18 minutes. Independent subset search found 8 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 7 | Catalog test tiles |
| 15m | 3 | 7 | Catalog test tiles |
| 22m | 6 | 18 | Check the drying rack → Catalog test tiles |
| 30m | 8 | 23 | Prepare the glaze batch → Catalog test tiles |
| 45m | 12 | 43 | Prepare the glaze batch → Check the drying rack → Catalog test tiles → Wash the measuring jars |
| 60m | 12 | 43 | Prepare the glaze batch → Check the drying rack → Catalog test tiles → Wash the measuring jars |
| 90m | 15 | 70 | Prepare the glaze batch → Check the drying rack → Trim a set of bowls → Catalog test tiles → Wash the measuring jars |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J76-0272
node jarvis-lab.mjs frontier J76-0272
node jarvis-lab.mjs sheet J76-0272 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1773. Distinct inputs do not imply distinct answers.
