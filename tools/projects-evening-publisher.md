# The 8 PM India time project studio

**Primary timer: 20:00 IST in Delhi, every day (`30 14 * * *` UTC).** The [Evening project studio](../.github/workflows/evening-commit-push.yml) starts on a GitHub-hosted runner. No laptop, chat prompt or local staging is needed. It authors a standalone project, verifies it, then pushes its original commits to `arena/b0d3de78-projects`. The timer is not a guarantee of a push at 20:00: GitHub can delay a scheduled run and checks take time.

**If nothing appeared at 8:** look at the [Actions run history](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml). A failed **plan** means no commits were authored or pushed by that run. For example, if the assigned branch contains an unmerged contributor PR, finish its review and merge normally. Do not force-push or remove the guard. Additional scheduled checks at **20:45, 21:45, 22:45 and 23:45 IST** retry only if the edition is still missing. All share the same concurrency group and Git-history marker; if it is already published there is nothing to build or push. A timer delayed past midnight still targets the most recent 8 PM, never the upcoming evening or an arbitrary backlog. Commits keep their real timestamps.

## What gets made?

Each project lives in [`nightly/YYYY-MM-DD/`](../nightly/) with setup instructions, executable rules, activities, solution keys and its own `node check.cjs`. Download the folder and open `index.html`—even without a server or internet connection. To share a playable URL, put that folder on a static host. Pushing source to GitHub is **not** a public web deployment.

### The topic rotation

**Ten different field labs, then one legacy night.** The first slot is anchored to **the 2026-11-30 edition**. The topic is predictable; the daily commit count is still selected separately. This is a reviewed procedural compiler, not an agent authorized to target arbitrary systems or run third-party code.

| Slot | Topic | What you can do in the app |
| ---: | --- | --- |
| 1 | **Claude storyboard → video** | Write or import a shot list. Scrub a captioned animation, render and download a **silent WebM**, and export WebVTT captions. The optional Claude brief specifies the edition’s exact shot contract. |
| 2 | **Ransomware recovery** | Compare **fictional backup records**: clean-point evidence, independently held copies, integrity checks, acceptable data loss, transfer time and restore drills. No files are scanned, changed or encrypted. |
| 3 | **Software reliability** | Check a synthetic canary window against traffic, error rate, p95 latency and unused capacity. No deployment or network target. |
| 4 | **Phishing response** | Triage an **already-reported** incident by observed impact, independently verified contact, acknowledgement and handoff deadlines. No emails, lures, links, tracking or credential collection. |
| 5 | **Accessibility** | Measure actual sRGB text contrast, focus visibility, target size and reduced motion. This is a design review, not a full certification. |
| 6 | **OSINT source verification** | Evaluate fictional civic claims. Group copies by origin, exclude reprints, stale and withdrawn records, and flag original evidence that disagrees. No scraping, personal profiles or live lookups. |
| 7 | **Claude tool development** | Export a Claude-compatible JSON tool definition and prompt pack, and validate trial inputs against the schema. The edition also exposes a read-only local MCP tool. |
| 8 | **Data engineering** | Check measurement batches for duplicate IDs, unexpected units, out-of-range values and sampling gaps before import. |
| 9 | **Sustainable technology** | Compare solar harvest, daytime/overnight demand, usable battery capacity and reserve in watt-hours. |
| 10 | **Audio production** | Budget a podcast edit: program length, crossfade overlap, inserted silence and uncompressed PCM storage. |
| 11 | **Legacy slot** | Rotate across planning desks, constellation games, date itineraries and keepsake puzzles in successive cycles. Existing editions keep their original rules. If a basic planner would repeat, its original procedural fallback still applies. |

Each field edition has a genuinely different **acceptance contract** (e.g. restoration limits, corroboration requirements, schema bounds or film format). It includes an editable local workbench, exportable review notes, and cases with one qualifying record and two independently checked near misses. The archive rejects reused contracts, not just repeated names. Security projects are defensive exercises using invented evidence, not autonomous offensive workflows.

**Claude is optional.** The two Claude workbenches include a real local stdio MCP adapter (`node rules.js --mcp`); each exposes exactly one side-effect-free validation/preparation tool. Their own README explains how to attach a compatible client. The nightly runner never signs in to Claude or calls a model. In the video lab, **the browser**, not Claude, draws and encodes the motion graphic. Current Chrome/Chromium supports the tested WebM path; where WebM recording is unavailable, storyboard JSON and subtitles still work. Do not give private material to an optional external model.

To see the next 11 topics, run `make evening-topics`. To explore ten real sample apps without a GitHub write (use a new output directory):

```sh
python3 -m tools.studio.preview render fieldwork build/fieldwork-demo --cards 3
# Open build/fieldwork-demo/index.html: the atlas links to all ten workbenches.
```

## Why 100, 150, 200, 250 or 300 commits?

One of those five sizes is selected pseudo-randomly using the repository and Delhi edition date, so recovery checks choose the same count. It does **not** depend on any unpushed commits. The first commit contains a usable, indexed app with its first case. Each following commit adds one whole solver-checked case or legacy activity—not a date-only change. The deck discovers those cards immediately. It is **one project with that many activities**, not a claim to have invented hundreds of separate apps or manually coded features each night. The compiler verifies the complete rendered deck before committing its exact bytes; each addition is checked for whitespace errors as it is staged. No empty commits, backdating, counter-only edits or impersonation. The author is `github-actions[bot]`.

## What runs with permission to write?

1. **Plan** on `main` pins the delivery head, `main`, the day and target. **Author** runs in a disposable checkout with read-only repository permission and no stored Git credentials. It exports a Git bundle without pushing.
2. **Verify** audits the exact linear, nonempty, bot-authored range and its narrow path allowlist, tests the prospective merge with `make verify`, runs the new app’s own checker, and actually solves an activity in Chromium along with the original Between Us browser suite. A broken batch does not ship.
3. **Publish**, only for the first attempt of a scheduled run, fast-forwards the assigned branch after confirming the tested heads and the most recently due 8 PM edition are still current. The same atomic push that delivers the app records its edition day in Git history. A duplicate day, retry, conflict or moved branch cannot silently replace a project. No force pushes or pushes to `main`. The write job does not execute the generated code.
4. **Checks** explicitly dispatches Project checks on the pushed SHA (bot pushes need not trigger push CI). **Deliver** opens/reuses a PR and requests a normal unsquashed merge only after green checks. It never approves a review, bypasses protections, or changes repository settings. No nightly PR comments.

A successful **branch push** and a successful **merge to `main`** are different. If repository policy disallows bot PR creation, the verified work is still on the assigned branch and the summary says why there was no PR. Future days can extend unmerged *studio-only* history only after validating every prior batch and confirming successful remote CI at the tip and no failing/pending PR checks. Unfinished human work or failed remote CI stops publication rather than overwriting it.

## See the result without waiting for the clock

The [Actions page](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml) lists each run. A manual **Run workflow** on `main` is an optional **full rehearsal**, never a second push: it really creates the day’s commits in runner storage and runs all pre-push checks. If the date is already in Git history, it does not author it again. Successful verification attaches the actual standalone project as `night-school-YYYY-MM-DD` (14 days). On storyboard nights there is also a `motion-sample-YYYY-MM-DD` artifact with a real browser-encoded and decoded WebM, its storyboard and captions; no media binaries are committed. `evening-handoff` (30 days) and the job summaries distinguish selection, authoring, verification, push and PR. Inspect the first failed job and compare its candidate SHA with the remote; a failed final confirmation is not proof that no push occurred. GitHub Actions availability and repository policies still apply.

`git fetch --no-tags origin && make evening-plan` is an optional read-only inspection. It is **not** required to run the studio. The previous draft-release stager was retired after confirming its inventory was empty; no old release assets were deleted. `make evening-stage` is no longer part of the workflow.
