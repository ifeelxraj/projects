# Kitchen prep · a Jarvis focus exercise

**Which preparation can be finished before the service check?** A finished handoff item no longer occupies the focus block. The remaining items still need to meet their own cutoffs.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j36-kitchen-prep-listed/) | J36-0440 | Portion the lunch batch → Check serving weights | 10 | 29 | 1 |
| [overrun](../focus-lab/j37-kitchen-prep-overrun/) | J37-0440 | Portion the lunch batch → Label storage tubs | 8 | 22 | 1 |
| [handoff](../focus-lab/j38-kitchen-prep-handoff/) | J38-0440 | Portion the lunch batch → Check serving weights | 10 | 29 | 1 |
| [walk-in](../focus-lab/j39-kitchen-prep-walk-in/) | J39-0440 | Portion the lunch batch → Check serving weights | 10 | 29 | 1 |
| [rush](../focus-lab/j40-kitchen-prep-rush/) | J40-0440 | Check serving weights → Label storage tubs → List tomorrow’s stock | 9 | 27 | 1 |

## A worked decision: J36-0380

Budget: **30 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Portion the lunch batch | 17m | high | 14m | open |
| T02 | Prep the garnish tray | 14m | normal | 42m | open |
| T03 | Label storage tubs | 5m | normal | — | open |
| T04 | Check serving weights | 12m | high | 32m | open |
| T05 | List tomorrow’s stock | 10m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Check serving weights → Prep the garnish tray**: 8 points in 26 minutes. The optimum selects **Check serving weights → Label storage tubs → List tomorrow’s stock**: 9 points in 27 minutes. Independent subset search found 13 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 5 | Label storage tubs |
| 15m | 5 | 12 | Check serving weights |
| 22m | 8 | 17 | Check serving weights → Label storage tubs |
| 30m | 9 | 27 | Check serving weights → Label storage tubs → List tomorrow’s stock |
| 45m | 12 | 41 | Check serving weights → Prep the garnish tray → Label storage tubs → List tomorrow’s stock |
| 60m | 12 | 41 | Check serving weights → Prep the garnish tray → Label storage tubs → List tomorrow’s stock |
| 90m | 12 | 41 | Check serving weights → Prep the garnish tray → Label storage tubs → List tomorrow’s stock |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J36-0380
node jarvis-lab.mjs frontier J36-0380
node jarvis-lab.mjs sheet J36-0380 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 1 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 897. Distinct inputs do not imply distinct answers.
