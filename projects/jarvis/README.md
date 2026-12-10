# Jarvis · personal command desk

A standalone browser and terminal assistant for a single operator. Capture tasks and notes, get a briefing, set a focus timer, or ask Jarvis to fit work into the time you have. The built-in command engine runs locally: **no account, model, API key, package install, or internet connection is required**. It is a skill-based assistant, not a newly trained language model. Open-ended chat is optional.

## Run it

Use **Node.js 22+**. From the repository root:

```sh
cd projects/jarvis
npm start
```

Open **http://127.0.0.1:4400** on the same computer, or use the supplied live preview. To publish the built-in desk on a preview host, set `HOST=0.0.0.0 PORT=4400`. The browser uses only relative app URLs. `public/` is also suitable for a static web host; `/ask` is unavailable there.

For the terminal instead: `npm run cli`. Type one command per line, then `/exit`. `npm run demo` replays the [sample session](examples/jarvis-session.txt). Terminal state lives only for that process. The terminal can report a timer when asked; it does not send background alarms.

## Try a real session

```text
add task Review the launch brief | 20m | high
add task Inbox sweep | 15m | low
note: The field recorder lives in the blue case
plan 30 minutes
find notes recorder
done T01
daily briefing
```

On a new desk the 30-minute plan picks **Review the launch brief**: the two tasks need 35 minutes together, and the review is worth more priority points. Planning never checks off tasks for you. `T01` is a task ID, not a row number; `N03` is a note ID. The queue and memory views work without memorizing commands. `Ctrl/Cmd + K` focuses the command box. The Command library prefills examples without running them.

| Skill | Examples and behavior |
| --- | --- |
| Queue | `add task Prepare slides \| 25m \| high \| by tomorrow 17:00`, `list tasks`, `done T01`, `reopen T01`, `remove T01` (completed only). Default estimate 15m, normal priority. A deadline is used for planning; it is not a push notification. |
| Planner | `plan my next 45 minutes`. Only whole, unfinished tasks that meet their deadlines fit. Maximize priority points (low 1, normal 3, high 5), then task count, then leave more minutes free. Ties use stable IDs in deadline order. Each block is 1–240 minutes; up to 120 tasks in the queue. |
| Memory | `note: Check the mockup`, `find notes mockup`, `list notes`, `forget N02`. Search ignores case. Save up to 160 notes of 1,000 characters each. |
| Focus | `timer 25m for Deep work`, `timer status`, `stop timer`. One timer at a time. The browser compares the end timestamp to the current clock, including after a reload. Keep the page open to see the finish message; it is not an OS alarm. |
| Briefing and clock | `brief me`, `my agenda`, `what time is it`, `date`. Deadlines are interpreted on **this device**; a date without a time means 23:59 local. |
| Calculator | `calculate (75 - 15) / 4`. A bounded arithmetic parser, not JavaScript or a shell. |
| Voice | Choose the microphone to dictate **one** command in a supported browser, review the text, then send. The browser may use a network speech service and will request permission. There is no wake word or always-on recording. Spoken replies are opt-in and restricted to installed on-device voices. |

## Optional: talk to your own local model

If you already run Ollama on this computer, choose an installed model from `ollama list`. Start Jarvis with the same model name, for example on a POSIX shell:

```sh
JARVIS_MODEL='your-installed-model-name' npm start
```

Open the **loopback** address from the startup instructions. Type `/ask Explain a focus block`. Only the question after `/ask` is sent to the configured model at `127.0.0.1:11434`. No task data, notes, transcript, tools or command-execution capability accompany it. The answer is displayed as text and cannot change your workspace. An absent model produces an explicit error, not a simulated answer. The bridge rejects shared-host mode; the live preview runs without a model. Jarvis does **not** download models or install Ollama.

## Storage and privacy

Browser tasks, notes and the timer use `localStorage` on the current origin. Conversation text is held in memory and disappears on reload. Other devices have their own workspaces; this is not encrypted storage or an authenticated multi-user service. Avoid sensitive notes on a shared device. If storage is blocked, full or unreadable, the desk warns you instead of overwriting it. To erase the desk, remove its site data in browser settings. No telemetry, analytics or server-side conversation log.

### Back up or restore a workspace

1. In **Preferences → Workspace storage**, choose **Export workspace JSON**. Keep `jarvis-workspace.json` somewhere private: it is a readable file, not encrypted. Export the *destination* desk too if you want a lasting way back.
2. On the destination browser, choose **Preview backup…** and select the file. Compare the current and incoming task, completed-task and note counts and timer. Expand **Inspect backup items** to read the incoming records. Nothing is uploaded, merged or written by preview. **Cancel** or **Escape** leaves the desk alone.
3. Choose **Replace workspace** only when you want the backup *instead of* the current desk. It restores task IDs, completion, estimates, priorities, deadlines, note timestamps and the saved ID sequence. An active timer keeps its original end time; an expired or not-yet-started timer is skipped. Chat and voice settings are not in the file.
4. Made a mistake? **Undo last restore** in Preferences recovers the previous desk until another workspace change or a reload. Undo lives only in this tab. For later recovery, preview and restore the copy you exported in step 1.

Jarvis accepts its version 1 UTF-8 JSON exports (up to 2 MiB). A newer version, missing or unknown fields, duplicate IDs, or invalid records are refused, not partially imported. If another tab changes the desk during review, cancel and preview again. A refused storage write leaves the current desk in place. If saving is already paused because storage is blocked or unreadable, you can still inspect a file or export the session, but not replace the saved data. To recover without clearing that data, open Jarvis in a fresh browser profile with storage enabled and restore there.

## Where to start reading

- [`public/jarvis-engine.mjs`](public/jarvis-engine.mjs): parse an explicit command into a reply and a new state. Unknown commands do not write anything.
- [`public/jarvis-planner.mjs`](public/jarvis-planner.mjs): deadline-aware dynamic programming, shared by the web and terminal. [`public/jarvis-state.mjs`](public/jarvis-state.mjs) validates persisted records; [`public/jarvis-math.mjs`](public/jarvis-math.mjs) is the arithmetic grammar.
- [`public/index.html`](public/index.html), [`public/jarvis-app.mjs`](public/jarvis-app.mjs) and [`public/jarvis-console.css`](public/jarvis-console.css): accessible controls, optional browser speech, responsive views, and local artwork.
- [`public/jarvis-backup.mjs`](public/jarvis-backup.mjs): read and validate a bounded local file, prepare a replacement, and check for intervening edits before restore or undo. [`public/jarvis-backup-view.mjs`](public/jarvis-backup-view.mjs) connects those operations to the review dialog.
- [`jarvis-server.mjs`](jarvis-server.mjs) and [`jarvis-cli.mjs`](jarvis-cli.mjs): entry points. All application files live in this directory.

## Focus lab

[Reproduce a fictional focus decision](examples/focus-lab/). Compare time budgets, inspect alternative optimal sets, or print a worked example without modifying your own queue. Run `node jarvis-lab.mjs list` for available cases.

[Open the 17 worked playbooks](examples/focus-guides/). For a concrete first run: `node jarvis-lab.mjs replay J01-0398`. The launch review scores **9 points in 30 minutes**, compared with 8 for the priority-first shortcut. All 74,970 checked cases use fictional queues.

## Verification

`npm test` (or `make test`) runs the no-dependency unit, CLI and HTTP tests, including an independent exhaustive planner oracle. Local-model tests supply a fake response and check the bridge's contract; they do not require or claim to exercise a real installed model. `make demo` exercises a complete local session.

The [browser journey](browser/jarvis-journey.mjs) uses a temporary server, isolated browser storage and an installed Chrome/Chromium. It covers task capture, deadline planning, timer expiry, note search, persistence, export, no-model behavior and all six views at 320px. It also [restores a real download in a second browser profile](browser/jarvis-restore-journey.mjs), including cancel, refusal, offline replacement, undo and reload. Project checks run it in Chrome; running it locally is optional. From this folder:

```sh
npm ci --prefix browser --ignore-scripts --no-audit --no-fund
CHROME_PATH=/path/to/chrome npm --prefix browser test
```
