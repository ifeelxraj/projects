# Focus lab: test a decision without changing a real queue

From `projects/jarvis`, `node jarvis-lab.mjs list` shows the published workbooks. `show J01-0440` shows the physical tasks, time budget and independently verified reference. Use `replay J01-0440` to reconstruct **an empty, session-only desk** through the actual task commands and planner. The reported `simulatedStart` is a fixed teaching clock, not an observation or an instruction to backdate anything.

Each [fictional desk](../../lab/jarvis-desks.json) has five workloads: listed, a nine-minute overrun on task four, an already-completed fifth task, a walk-in sixth task, and a rush deadline and high priority on task four. For each workload vary seven block lengths, seven cutoff changes on the first task, six estimate changes on the second, and all three priorities on the third. There are 882 *distinct physical inputs* per workbook. The uniqueness check ignores display names, IDs, closed tasks, and absolute dates. Different queries can produce the same answer.

- `frontier CASE` compares all seven horizons with the other conditions held fixed. Scores cannot drop just because more time becomes available; the selected tasks can change.
- `sheet CASE > plan.html` produces a printable offline sheet; `receipt CASE > plan.json` saves a small result. `verify plan.json` reproduces the selected case instead of following a path or command in the file. A reproducible receipt is not a signature.
- `check` compares every published JSONL shard byte-for-byte with local regeneration. `check --complete` additionally requires all 85 workbooks. Each case runs the production deadline DP and an independent search that tries every feasible next item, comparing score, minutes and canonical task IDs. `optima` counts winning **sets**, not permutations. The empty set counts once.

No private task, model, or microphone is used to build or replay these cases. The one-record-per-original history is an explicitly generated regression corpus for the requested delivery, not 74,970 handcrafted features.
