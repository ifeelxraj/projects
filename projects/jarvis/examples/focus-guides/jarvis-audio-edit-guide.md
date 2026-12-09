# Audio edit · a Jarvis focus exercise

**Should the editor finish the cue patch or spend the block cleaning a longer take?** A longer block can change the chosen set, not just extend the previously selected tasks.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j11-audio-edit-listed/) | J11-0440 | Patch the opening cue → Label alternate takes → Write the edit log | 11 | 26 | 1 |
| [overrun](../focus-lab/j12-audio-edit-overrun/) | J12-0440 | Patch the opening cue → Label alternate takes → Write the edit log | 11 | 26 | 1 |
| [handoff](../focus-lab/j13-audio-edit-handoff/) | J13-0440 | Patch the opening cue → Check headphone levels → Label alternate takes | 11 | 29 | 1 |
| [walk-in](../focus-lab/j14-audio-edit-walk-in/) | J14-0440 | Patch the opening cue → Label alternate takes → Write the edit log | 11 | 26 | 1 |
| [rush](../focus-lab/j15-audio-edit-rush/) | J15-0440 | Check headphone levels → Label alternate takes → Write the edit log | 11 | 25 | 1 |

## A worked decision: J11-0127

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Patch the opening cue | 12m | high | 5m | open |
| T02 | Clean the interview take | 23m | high | 64m | open |
| T03 | Label alternate takes | 6m | low | — | open |
| T04 | Check headphone levels | 11m | normal | 33m | open |
| T05 | Write the edit log | 8m | normal | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Check headphone levels**: 3 points in 11 minutes. The optimum selects **Label alternate takes → Write the edit log**: 4 points in 14 minutes. Independent subset search found 5 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 8 | Write the edit log |
| 15m | 4 | 14 | Label alternate takes → Write the edit log |
| 22m | 6 | 19 | Check headphone levels → Write the edit log |
| 30m | 7 | 25 | Check headphone levels → Label alternate takes → Write the edit log |
| 45m | 11 | 42 | Check headphone levels → Clean the interview take → Write the edit log |
| 60m | 12 | 48 | Check headphone levels → Clean the interview take → Label alternate takes → Write the edit log |
| 90m | 12 | 48 | Check headphone levels → Clean the interview take → Label alternate takes → Write the edit log |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J11-0127
node jarvis-lab.mjs frontier J11-0127
node jarvis-lab.mjs sheet J11-0127 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1771. Distinct inputs do not imply distinct answers.
