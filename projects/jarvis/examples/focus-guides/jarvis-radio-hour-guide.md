# Radio hour · a Jarvis focus exercise

**Which checks finish before the presenter goes on air?** The rush workload brings a later job forward. Earliest-deadline order certifies that the chosen subset can actually run.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j51-radio-hour-listed/) | J51-0440 | Verify the running order → Check station identifiers | 10 | 25 | 1 |
| [overrun](../focus-lab/j52-radio-hour-overrun/) | J52-0440 | Verify the running order → Read listener messages → Archive cue notes | 9 | 25 | 1 |
| [handoff](../focus-lab/j53-radio-hour-handoff/) | J53-0440 | Verify the running order → Check station identifiers | 10 | 25 | 1 |
| [walk-in](../focus-lab/j54-radio-hour-walk-in/) | J54-0440 | Verify the running order → Time the news break → Read listener messages | 13 | 26 | 1 |
| [rush](../focus-lab/j55-radio-hour-rush/) | J55-0440 | Verify the running order → Read listener messages → Archive cue notes | 9 | 25 | 1 |

## A worked decision: J51-0165

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Verify the running order | 10m | high | 14m | open |
| T02 | Trim the guest segment | 21m | normal | 52m | open |
| T03 | Read listener messages | 7m | high | — | open |
| T04 | Check station identifiers | 15m | high | 31m | open |
| T05 | Archive cue notes | 8m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Verify the running order**: 5 points in 10 minutes. The optimum selects **Read listener messages → Archive cue notes**: 6 points in 15 minutes. Independent subset search found 6 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 5 | 7 | Read listener messages |
| 15m | 6 | 15 | Read listener messages → Archive cue notes |
| 22m | 10 | 17 | Verify the running order → Read listener messages |
| 30m | 11 | 25 | Verify the running order → Read listener messages → Archive cue notes |
| 45m | 16 | 40 | Verify the running order → Check station identifiers → Read listener messages → Archive cue notes |
| 60m | 18 | 53 | Verify the running order → Check station identifiers → Trim the guest segment → Read listener messages |
| 90m | 19 | 61 | Verify the running order → Check station identifiers → Trim the guest segment → Read listener messages → Archive cue notes |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J51-0165
node jarvis-lab.mjs frontier J51-0165
node jarvis-lab.mjs sheet J51-0165 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 667. Distinct inputs do not imply distinct answers.
