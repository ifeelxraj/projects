# Archive intake · a Jarvis focus exercise

**Can the deposit be documented before intake closes?** The preservation task and loose catalog work have different time constraints. A partially completed task is not counted as a delivered result.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j66-archive-intake-listed/) | J66-0440 | Check deposit condition → Number the folders → Prepare storage sleeves | 9 | 29 | 1 |
| [overrun](../focus-lab/j67-archive-intake-overrun/) | J67-0440 | Check deposit condition → Number the folders → Prepare storage sleeves | 9 | 29 | 1 |
| [handoff](../focus-lab/j68-archive-intake-handoff/) | J68-0440 | Check deposit condition → Number the folders | 8 | 21 | 1 |
| [walk-in](../focus-lab/j69-archive-intake-walk-in/) | J69-0440 | Check deposit condition → Photograph a damaged cover | 10 | 27 | 1 |
| [rush](../focus-lab/j70-archive-intake-rush/) | J70-0440 | Check deposit condition → Number the folders → Prepare storage sleeves | 9 | 29 | 1 |

## A worked decision: J66-0147

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Check deposit condition | 15m | high | 17m | open |
| T02 | Transcribe the intake log | 25m | normal | 68m | open |
| T03 | Number the folders | 6m | high | — | open |
| T04 | Cross-check box labels | 17m | normal | 46m | open |
| T05 | Prepare storage sleeves | 8m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Check deposit condition**: 5 points in 15 minutes. The optimum selects **Number the folders → Prepare storage sleeves**: 6 points in 14 minutes. Independent subset search found 5 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 5 | 6 | Number the folders |
| 15m | 6 | 14 | Number the folders → Prepare storage sleeves |
| 22m | 10 | 21 | Check deposit condition → Number the folders |
| 30m | 11 | 29 | Check deposit condition → Number the folders → Prepare storage sleeves |
| 45m | 13 | 38 | Check deposit condition → Cross-check box labels → Number the folders |
| 60m | 14 | 46 | Check deposit condition → Cross-check box labels → Number the folders → Prepare storage sleeves |
| 90m | 17 | 71 | Check deposit condition → Cross-check box labels → Transcribe the intake log → Number the folders → Prepare storage sleeves |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J66-0147
node jarvis-lab.mjs frontier J66-0147
node jarvis-lab.mjs sheet J66-0147 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 957. Distinct inputs do not imply distinct answers.
