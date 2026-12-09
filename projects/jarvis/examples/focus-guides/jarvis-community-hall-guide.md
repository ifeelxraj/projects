# Community hall · a Jarvis focus exercise

**What can the coordinator finish before the doors open?** Not every unfinished item is equally valuable. The urgency control applies to the signs, not to the entire queue.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j56-community-hall-listed/) | J56-0440 | Check the access route → Place the entry signs → Stack spare leaflets | 9 | 24 | 1 |
| [overrun](../focus-lab/j57-community-hall-overrun/) | J57-0440 | Set up the welcome desk → Place the entry signs | 8 | 28 | 2 |
| [handoff](../focus-lab/j58-community-hall-handoff/) | J58-0440 | Check the access route → Place the entry signs | 8 | 19 | 1 |
| [walk-in](../focus-lab/j59-community-hall-walk-in/) | J59-0440 | Check the access route → Check a second entrance → Stack spare leaflets | 11 | 29 | 1 |
| [rush](../focus-lab/j60-community-hall-rush/) | J60-0440 | Check the access route → Place the entry signs → Stack spare leaflets | 9 | 24 | 1 |

## A worked decision: J56-0271

Budget: **22 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Set up the welcome desk | 20m | high | 22m | open |
| T02 | Arrange the seating rows | 20m | normal | 59m | open |
| T03 | Place the entry signs | 8m | low | — | open |
| T04 | Check the access route | 11m | high | 32m | open |
| T05 | Stack spare leaflets | 5m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Set up the welcome desk**: 5 points in 20 minutes. The optimum selects **Check the access route → Stack spare leaflets**: 6 points in 16 minutes. Independent subset search found 9 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 1 | 5 | Stack spare leaflets |
| 15m | 5 | 11 | Check the access route |
| 22m | 6 | 16 | Check the access route → Stack spare leaflets |
| 30m | 7 | 24 | Check the access route → Place the entry signs → Stack spare leaflets |
| 45m | 12 | 44 | Set up the welcome desk → Check the access route → Place the entry signs → Stack spare leaflets |
| 60m | 14 | 56 | Set up the welcome desk → Check the access route → Arrange the seating rows → Stack spare leaflets |
| 90m | 15 | 64 | Set up the welcome desk → Check the access route → Arrange the seating rows → Place the entry signs → Stack spare leaflets |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J56-0271
node jarvis-lab.mjs frontier J56-0271
node jarvis-lab.mjs sheet J56-0271 > plan.html
```

Across this desk’s 4,410 generated queries, 0 have no task that fits, 456 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 1488. Distinct inputs do not imply distinct answers.
