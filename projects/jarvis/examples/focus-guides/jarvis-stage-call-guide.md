# Stage call · a Jarvis focus exercise

**Can the stage crew complete the cue check before call time?** An extra request can force a new optimal set. Jarvis does not promise that an earlier recommendation survives a changed queue.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j71-stage-call-listed/) | J71-0440 | Verify the light preset → Mark rehearsal props → File the call sheet | 11 | 29 | 1 |
| [overrun](../focus-lab/j72-stage-call-overrun/) | J72-0440 | Walk the opening cues → File the call sheet | 8 | 24 | 1 |
| [handoff](../focus-lab/j73-stage-call-handoff/) | J73-0440 | Verify the light preset → Mark rehearsal props | 8 | 23 | 1 |
| [walk-in](../focus-lab/j74-stage-call-walk-in/) | J74-0440 | Check a curtain cue → Verify the light preset → File the call sheet | 13 | 30 | 1 |
| [rush](../focus-lab/j75-stage-call-rush/) | J75-0440 | Verify the light preset → Mark rehearsal props → File the call sheet | 11 | 29 | 1 |

## A worked decision: J71-0128

Budget: **15 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Walk the opening cues | 18m | high | 12m | open |
| T02 | Measure the scene change | 16m | normal | 55m | open |
| T03 | Mark rehearsal props | 9m | normal | — | open |
| T04 | Verify the light preset | 14m | high | 38m | open |
| T05 | File the call sheet | 6m | normal | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Verify the light preset**: 5 points in 14 minutes. The optimum selects **Mark rehearsal props → File the call sheet**: 6 points in 15 minutes. Independent subset search found 5 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 3 | 6 | File the call sheet |
| 15m | 6 | 15 | Mark rehearsal props → File the call sheet |
| 22m | 8 | 20 | Verify the light preset → File the call sheet |
| 30m | 11 | 29 | Verify the light preset → Mark rehearsal props → File the call sheet |
| 45m | 14 | 45 | Verify the light preset → Measure the scene change → Mark rehearsal props → File the call sheet |
| 60m | 14 | 45 | Verify the light preset → Measure the scene change → Mark rehearsal props → File the call sheet |
| 90m | 14 | 45 | Verify the light preset → Measure the scene change → Mark rehearsal props → File the call sheet |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J71-0128
node jarvis-lab.mjs frontier J71-0128
node jarvis-lab.mjs sheet J71-0128 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1541. Distinct inputs do not imply distinct answers.
