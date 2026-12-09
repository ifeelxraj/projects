# Design critique · a Jarvis focus exercise

**Which artifacts are ready for the first feedback round?** If scores tie, count matters before slack. Inspect both the used minutes and the chosen IDs rather than judging by the longest occupied block.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j61-design-crit-listed/) | J61-0440 | Run the contrast check → Annotate visual examples → Sort the draft cards | 9 | 30 | 1 |
| [overrun](../focus-lab/j62-design-crit-overrun/) | J62-0440 | Refine the flow diagram → Annotate visual examples | 6 | 27 | 1 |
| [handoff](../focus-lab/j63-design-crit-handoff/) | J63-0440 | Run the contrast check → Annotate visual examples | 8 | 23 | 1 |
| [walk-in](../focus-lab/j64-design-crit-walk-in/) | J64-0440 | Run the contrast check → Annotate visual examples → Sort the draft cards | 9 | 30 | 1 |
| [rush](../focus-lab/j65-design-crit-rush/) | J65-0440 | Run the contrast check → Annotate visual examples → Sort the draft cards | 9 | 30 | 1 |

## A worked decision: J61-0271

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Prepare the critique board | 22m | high | 26m | open |
| T02 | Refine the flow diagram | 13m | normal | 48m | open |
| T03 | Annotate visual examples | 10m | low | — | open |
| T04 | Run the contrast check | 13m | high | 34m | open |
| T05 | Sort the draft cards | 7m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Prepare the critique board**: 5 points in 22 minutes. The optimum selects **Run the contrast check → Sort the draft cards**: 6 points in 20 minutes. Independent subset search found 9 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 1 | 7 | Sort the draft cards |
| 15m | 5 | 13 | Run the contrast check |
| 22m | 6 | 20 | Run the contrast check → Sort the draft cards |
| 30m | 8 | 26 | Run the contrast check → Refine the flow diagram |
| 45m | 10 | 43 | Run the contrast check → Refine the flow diagram → Annotate visual examples → Sort the draft cards |
| 60m | 10 | 43 | Run the contrast check → Refine the flow diagram → Annotate visual examples → Sort the draft cards |
| 90m | 10 | 43 | Run the contrast check → Refine the flow diagram → Annotate visual examples → Sort the draft cards |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J61-0271
node jarvis-lab.mjs frontier J61-0271
node jarvis-lab.mjs sheet J61-0271 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 406 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1933. Distinct inputs do not imply distinct answers.
