# Editorial close · a Jarvis focus exercise

**Can a small editorial team close the lead article before copy deadline?** Look for the first longer block that changes the winning set. The score cannot fall when only the block grows, but individual assignments can change.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j81-editorial-close-listed/) | J81-0440 | Fact-check the sidebar → Proof photo credits | 8 | 30 | 1 |
| [overrun](../focus-lab/j82-editorial-close-overrun/) | J82-0440 | Fact-check the sidebar → Proof photo credits | 8 | 30 | 1 |
| [handoff](../focus-lab/j83-editorial-close-handoff/) | J83-0440 | Fact-check the sidebar → Proof photo credits | 8 | 30 | 1 |
| [walk-in](../focus-lab/j84-editorial-close-walk-in/) | J84-0440 | Check a replacement quote → Proof photo credits → Update the issue index | 11 | 30 | 1 |
| [rush](../focus-lab/j85-editorial-close-rush/) | J85-0440 | Review the page proof → Proof photo credits | 8 | 24 | 1 |

## A worked decision: J81-0254

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Approve the lead edit | 23m | high | 22m | open |
| T02 | Fact-check the sidebar | 18m | high | 60m | open |
| T03 | Proof photo credits | 8m | normal | — | open |
| T04 | Review the page proof | 16m | normal | 44m | open |
| T05 | Update the issue index | 10m | normal | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Fact-check the sidebar**: 5 points in 18 minutes. The optimum selects **Proof photo credits → Update the issue index**: 6 points in 18 minutes. Independent subset search found 6 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 8 | Proof photo credits |
| 15m | 3 | 8 | Proof photo credits |
| 22m | 6 | 18 | Proof photo credits → Update the issue index |
| 30m | 8 | 26 | Fact-check the sidebar → Proof photo credits |
| 45m | 11 | 36 | Fact-check the sidebar → Proof photo credits → Update the issue index |
| 60m | 14 | 52 | Review the page proof → Fact-check the sidebar → Proof photo credits → Update the issue index |
| 90m | 14 | 52 | Review the page proof → Fact-check the sidebar → Proof photo credits → Update the issue index |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J81-0254
node jarvis-lab.mjs frontier J81-0254
node jarvis-lab.mjs sheet J81-0254 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1648. Distinct inputs do not imply distinct answers.
