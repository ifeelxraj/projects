# Reading room · a Jarvis focus exercise

**Can a librarian prepare the requested folios before the reading slot?** The index lookup is short but not urgent by default. Watch the result when it competes for the same minutes as the folio preparation.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j06-reading-room-listed/) | J06-0440 | Prepare requested folios → Check index references | 8 | 26 | 1 |
| [overrun](../focus-lab/j07-reading-room-overrun/) | J07-0440 | Prepare requested folios → Check index references | 8 | 26 | 1 |
| [handoff](../focus-lab/j08-reading-room-handoff/) | J08-0440 | Prepare requested folios → Check index references | 8 | 26 | 1 |
| [walk-in](../focus-lab/j09-reading-room-walk-in/) | J09-0440 | Set out reading stands → Check index references → Replace shelf labels | 11 | 26 | 1 |
| [rush](../focus-lab/j10-reading-room-rush/) | J10-0440 | Replace shelf labels → Prepare requested folios | 10 | 30 | 1 |

## A worked decision: J06-0254

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Prepare requested folios | 18m | high | 18m | open |
| T02 | Sort the returns trolley | 20m | normal | — | open |
| T03 | Check index references | 8m | normal | 44m | open |
| T04 | Replace shelf labels | 12m | normal | 47m | open |
| T05 | Enter circulation totals | 10m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Prepare requested folios**: 5 points in 18 minutes. The optimum selects **Check index references → Replace shelf labels**: 6 points in 20 minutes. Independent subset search found 9 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 8 | Check index references |
| 15m | 3 | 8 | Check index references |
| 22m | 6 | 20 | Check index references → Replace shelf labels |
| 30m | 8 | 26 | Prepare requested folios → Check index references |
| 45m | 11 | 38 | Prepare requested folios → Check index references → Replace shelf labels |
| 60m | 14 | 58 | Prepare requested folios → Check index references → Replace shelf labels → Sort the returns trolley |
| 90m | 15 | 68 | Prepare requested folios → Check index references → Replace shelf labels → Sort the returns trolley → Enter circulation totals |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J06-0254
node jarvis-lab.mjs frontier J06-0254
node jarvis-lab.mjs sheet J06-0254 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 2150. Distinct inputs do not imply distinct answers.
