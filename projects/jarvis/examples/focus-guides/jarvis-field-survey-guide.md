# Field survey · a Jarvis focus exercise

**Which observations can be prepared before the survey window closes?** The added walk-in has its own deadline. It can improve the score without increasing the planning horizon.

## Same 30 minutes, five actual workloads

In this comparison the first deadline and second estimate are unchanged and the third task has normal priority. Each row uses the same public planning rule; the workload changes the actual queue.

| Workload | Reproduce | Selected tasks, in order | Points | Minutes used | Optimal sets |
| --- | --- | --- | ---: | ---: | ---: |
| [listed](../focus-lab/j26-field-survey-listed/) | J26-0440 | Record shade readings → Calibrate the rain gauge | 10 | 30 | 1 |
| [overrun](../focus-lab/j27-field-survey-overrun/) | J27-0440 | Record shade readings → Sketch the transect | 8 | 27 | 1 |
| [handoff](../focus-lab/j28-field-survey-handoff/) | J28-0440 | Record shade readings → Calibrate the rain gauge | 10 | 30 | 1 |
| [walk-in](../focus-lab/j29-field-survey-walk-in/) | J29-0440 | Record shade readings → Calibrate the rain gauge | 10 | 30 | 1 |
| [rush](../focus-lab/j30-field-survey-rush/) | J30-0440 | Calibrate the rain gauge → Sketch the transect → Dry the field notebook | 9 | 30 | 1 |

## A worked decision: J26-0399

Budget: **30 minutes**. Times below are offsets from the simulated start. The physical workspace is fictional and independent of your own desk.

| ID | Task | Estimate | Priority | Due after start | State |
| --- | --- | ---: | --- | --- | --- |
| T01 | Record shade readings | 16m | high | 19m | open |
| T02 | Catalog sample labels | 19m | normal | — | open |
| T03 | Sketch the transect | 11m | high | 58m | open |
| T04 | Calibrate the rain gauge | 14m | high | 37m | open |
| T05 | Dry the field notebook | 5m | low | — | open |

A priority-first shortcut (highest points first, then lowest ID, skip anything that cannot fit next) selects **Record shade readings → Sketch the transect**: 10 points in 27 minutes. The optimum selects **Calibrate the rain gauge → Sketch the transect → Dry the field notebook**: 11 points in 30 minutes. Independent subset search found 15 feasible sets, including the empty one, and 1 optimal set(s).

Change only the budget and compare:

| Block | Points | Minutes used | Selected tasks |
| ---: | ---: | ---: | --- |
| 10m | 1 | 5 | Dry the field notebook |
| 15m | 5 | 11 | Sketch the transect |
| 22m | 6 | 16 | Sketch the transect → Dry the field notebook |
| 30m | 11 | 30 | Calibrate the rain gauge → Sketch the transect → Dry the field notebook |
| 45m | 15 | 41 | Record shade readings → Calibrate the rain gauge → Sketch the transect |
| 60m | 18 | 60 | Record shade readings → Calibrate the rain gauge → Sketch the transect → Catalog sample labels |
| 90m | 19 | 65 | Record shade readings → Calibrate the rain gauge → Sketch the transect → Catalog sample labels → Dry the field notebook |

From the Jarvis folder:

```sh
node jarvis-lab.mjs replay J26-0399
node jarvis-lab.mjs frontier J26-0399
node jarvis-lab.mjs sheet J26-0399 > plan.html
```

Across this desk’s 4,410 generated queries, 126 have no task that fits, 0 have multiple optimal sets, and the priority-first shortcut leaves points on the table in 911. Distinct inputs do not imply distinct answers.
