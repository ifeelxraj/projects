# Exhibit install · a Jarvis focus exercise

**Can the team finish the fragile display before the visitor walkthrough?** A task can fit by itself but still displace two others. Use the number of optimal sets to see whether the displayed arrangement is forced.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j21-exhibit-install-listed/) | J21-0440 | Inspect the case lighting → Check the route map | 8 | 26 | 1 |
| [overrun](../focus-lab/j22-exhibit-install-overrun/) | J22-0440 | Align the wall captions → Check the route map → Pack the spare fittings | 7 | 30 | 1 |
| [handoff](../focus-lab/j23-exhibit-install-handoff/) | J23-0440 | Inspect the case lighting → Check the route map | 8 | 26 | 1 |
| [walk-in](../focus-lab/j24-exhibit-install-walk-in/) | J24-0440 | Inspect the case lighting → Check the route map | 8 | 26 | 1 |
| [rush](../focus-lab/j25-exhibit-install-rush/) | J25-0440 | Inspect the case lighting → Check the route map | 8 | 26 | 1 |

## A worked decision: J21-0128

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Set the display mount | 24m | high | 21m | open |
| T02 | Align the wall captions | 12m | normal | 49m | open |
| T03 | Check the route map | 8m | normal | — | open |
| T04 | Inspect the case lighting | 18m | high | 50m | open |
| T05 | Pack the spare fittings | 6m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Align the wall captions**: 3 points in 12 minutes. The optimum selects **Check the route map → Pack the spare fittings**: 4 points in 14 minutes. Independent subset search found 5 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 8 | Check the route map |
| 15m | 4 | 14 | Check the route map → Pack the spare fittings |
| 22m | 6 | 20 | Align the wall captions → Check the route map |
| 30m | 8 | 26 | Inspect the case lighting → Check the route map |
| 45m | 12 | 44 | Align the wall captions → Inspect the case lighting → Check the route map → Pack the spare fittings |
| 60m | 12 | 44 | Align the wall captions → Inspect the case lighting → Check the route map → Pack the spare fittings |
| 90m | 12 | 44 | Align the wall captions → Inspect the case lighting → Check the route map → Pack the spare fittings |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J21-0128
node jarvis-lab.mjs frontier J21-0128
node jarvis-lab.mjs sheet J21-0128 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1124. Distinct inputs do not imply distinct answers.
