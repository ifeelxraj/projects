# Study session · a Jarvis focus exercise

**How much of a mixed revision queue fits before the tutorial?** A normal-priority pair can beat one high-priority task. Jarvis scores the complete feasible set, not merely the first item.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j31-study-session-listed/) | J31-0440 | Prepare tutorial questions → Summarize key terms → Organize index cards | 9 | 26 | 1 |
| [overrun](../focus-lab/j32-study-session-overrun/) | J32-0440 | Prepare tutorial questions → Summarize key terms → Organize index cards | 9 | 26 | 1 |
| [handoff](../focus-lab/j33-study-session-handoff/) | J33-0440 | Prepare tutorial questions → Summarize key terms | 8 | 20 | 1 |
| [walk-in](../focus-lab/j34-study-session-walk-in/) | J34-0440 | Prepare tutorial questions → Summarize key terms → Organize index cards | 9 | 26 | 1 |
| [rush](../focus-lab/j35-study-session-rush/) | J35-0440 | Prepare tutorial questions → Summarize key terms → Organize index cards | 9 | 26 | 1 |

## A worked decision: J31-0147

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Prepare tutorial questions | 11m | high | 13m | open |
| T02 | Solve the practice set | 22m | high | 66m | open |
| T03 | Summarize key terms | 9m | high | — | open |
| T04 | Review worked examples | 15m | normal | 45m | open |
| T05 | Organize index cards | 6m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Prepare tutorial questions**: 5 points in 11 minutes. The optimum selects **Summarize key terms → Organize index cards**: 6 points in 15 minutes. Independent subset search found 6 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 5 | 9 | Summarize key terms |
| 15m | 6 | 15 | Summarize key terms → Organize index cards |
| 22m | 10 | 20 | Prepare tutorial questions → Summarize key terms |
| 30m | 11 | 26 | Prepare tutorial questions → Summarize key terms → Organize index cards |
| 45m | 15 | 42 | Prepare tutorial questions → Solve the practice set → Summarize key terms |
| 60m | 18 | 57 | Prepare tutorial questions → Review worked examples → Solve the practice set → Summarize key terms |
| 90m | 19 | 63 | Prepare tutorial questions → Review worked examples → Solve the practice set → Summarize key terms → Organize index cards |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J31-0147
node jarvis-lab.mjs frontier J31-0147
node jarvis-lab.mjs sheet J31-0147 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1294. Distinct inputs do not imply distinct answers.
