# The 8 PM India time project studio

**The target is a checked branch push at 20:00 IST (14:30 UTC), not starting the build at 20:00.** The [hosted workflow](../.github/workflows/evening-commit-push.yml) asks GitHub for preparation runs at **19:17 and 19:43 IST**. It authors and tests the full project first. If verification finishes early, the publisher holds the same runner until 20:00 and then checks both remote heads again. It can wait up to 45 minutes; it cannot publish tonight’s edition early. PR checks and merging happen **after** the branch push.

There is still a **20:00** timer, a **20:08** catch-up, and retries at **20:45, 21:45, 22:45 and 23:45 IST**. These entries specify `timezone: Asia/Kolkata` with local wall-clock hours. A separate six-times-a-day coverage rule (02:53, 06:53, 10:53, 14:53, 18:53, 22:53 UTC) includes **20:23 IST** and **00:23 IST**. It only asks what is due: it cannot backdate a commit, publish early or replay a completed evening. All these rules use GitHub's scheduler, **not** an independent service; a four-hour nominal interval is not a delivery guarantee. All publishing attempts use one concurrency group and the same Git-history marker. During 19:15–20:00 IST, even a delayed timer can prepare tonight if the previously due edition is already recorded. Otherwise it handles the most recently due 8 PM first, including after midnight. A completed day is never built a second time. Commit dates are real authoring times, not a simulated push time.

**This is best effort, not an exact-minute SLA.** GitHub can delay or drop [scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), runner availability and tests vary, and the network push takes time. Native scheduling needs no laptop or outside service. If the native clock repeatedly produces **no run**, an [optional managed cloud clock](ops/managed-clock.md) can wake the same checked workflow *before* 20:00 without a laptop or VPS. A [systemd timer](ops/) is available for an existing host. It is not installed or running just because these files are merged.

### If nothing appeared at 8

1. Look at the [studio run history](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml) and the [assigned branch](https://github.com/ifeelxraj/projects/tree/arena/b0d3de78-projects/nightly). A successful **handoff** can mean **zero** pushes. Compare its actual planner clock, latest due day, eligible preparation day and selected count with the cron label. If **author**, **verify** or **publish** is still running for tonight, let it finish. If planning held an unmerged contributor change, finish its normal review first; do not bypass the guard.
2. If the due edition is missing and no delivery is in progress, a maintainer with repository write access can send **one** recovery wake-up using their already authenticated GitHub CLI:

   ```sh
   gh api --method POST repos/ifeelxraj/projects/dispatches -f event_type=evening-studio-recover
   ```

   This queues the real workflow on `main`; acceptance is **not** proof of a push. It accepts no date, branch, SHA, size or project overrides. The runner computes the currently due evening, checks the Git marker, authors, verifies and pushes through exactly the same gates as a timer. A late timer racing the wake-up can publish at most one edition. For unattended use, the [independent clock setup](ops/) provides a separate named tick at 19:25 and 20:05 IST, including bounded prebuild support. Do not put tokens in this repository or a public URL. The ordinary **Run workflow** button is still a read-only preview and has a separate concurrency group, so it cannot queue ahead of publication.
3. Confirm **publish** succeeded and its reported head is on the assigned branch. Check the PR or `main` separately; an API wake-up, a green preview, and a merge are not the same thing.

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

One of those five sizes is selected pseudo-randomly using the repository and Delhi edition date, so recovery checks choose the same count. It does **not** depend on any unpushed commits. The first commit contains a usable, indexed app with its first case. Each following commit adds one whole solver-checked case or legacy activity—not a date-only change. The deck discovers those cards immediately. It is **one project with that many activities**, not a claim to have invented hundreds of separate apps or manually coded features each night. The compiler verifies the complete rendered deck before committing its exact bytes; each addition is checked for whitespace errors as it is staged. No empty commits, backdating, counter-only edits or impersonation. The repo owner has opted to publish the owner-directed studio briefs using the verified `ifeelxraj` GitHub noreply as **author** beginning with the December 3, 2026 edition. **Committer and pusher remain `github-actions[bot]`**; every commit message explicitly identifies the generator. These are generated cases, not a claim that each was hand-written. The byline is pinned in reviewed compiler policy (not arbitrary workflow inputs), and the audit checks both identities and the provenance note on every commit. Earlier bot-only commits keep their original metadata.

## What runs with permission to write?

1. **Plan** on `main` pins the delivery head, `main`, the day and target. **Author** runs in a disposable checkout with read-only repository permission and no stored Git credentials. It exports a Git bundle without pushing.
2. **Verify** audits the exact linear, nonempty, studio-committed range and its narrow path allowlist, tests the prospective merge with `make verify`, runs the new app’s own checker, and actually solves an activity in Chromium along with the Phasepress design-to-offline-export proof and the original Between Us browser suite. A broken batch does not ship.
3. **Publish**, only on a first scheduled attempt or one of the two specifically named authenticated clock/recovery events, runs the publisher from the pinned, reviewed `main` (never the candidate). It checks the bundle, waits if prepared early, reads both remote heads again, rechecks the due day and pushes the tested SHA to the assigned branch without force. The same atomic push that delivers the app records its edition day in Git history. A duplicate day, retry, conflict or moved branch cannot silently replace a project. No force pushes or pushes to `main`. The write job does not execute the generated code.
4. **Checks** explicitly dispatches Project checks on the pushed SHA (bot pushes need not trigger push CI). **Deliver** opens/reuses a PR and requests a normal unsquashed merge only after green checks. It never approves a review, bypasses protections, or changes repository settings. No nightly PR comments.

A successful **branch push** and a successful **merge to `main`** are different. If repository policy disallows bot PR creation, the verified work is still on the assigned branch and the summary says why there was no PR. Future days can extend unmerged *studio-only* history only after validating every prior batch and confirming successful remote CI at the tip and no failing/pending PR checks. Unfinished human work or failed remote CI stops publication rather than overwriting it.

### Will this show on the owner’s profile?

The pusher, Git author and default-branch landing are separate facts. For an owner-directed edition the bundle auditor checks every author and automation committer, then the checks job confirms GitHub resolves the published tip to the expected accounts. The handoff reports the **confirmed merge SHA** separately. A single push can carry hundreds of eligible commits; the number of pushes is not the contribution count.

If the handoff has a published head but **no confirmed main merge**, use its comparison link to open or locate the PR. Confirm the head still matches the checked head, wait for required checks/reviews and choose **Create a merge commit**, not squash or rebase. If the head moved, inspect the new changes and checks; do not assume the old verification covers them. The studio will not bypass repository policy to get profile credit. Merging does not transfer old bot-only contributions. Even after an eligible landing, [GitHub's profile index](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions) can take up to 24 hours to reflect the commits. Neither a green workflow nor this handoff queries the owner's actual profile count.

To measure it separately, use the read-only [profile-day reporter](projects_profile_credit.py) from a checkout with an already authenticated `gh` CLI:

```sh
python3 tools/projects_profile_credit.py ifeelxraj 2026-12-04 --goal 10000
```

Use the requested GitHub calendar date. The query asks for that date’s 00:00:00Z–23:59:59Z collection; it does not recompute credit from local commit timestamps. **Personal commit contributions** come directly from `totalCommitContributions`. The calendar square includes other activity; visible repository detail (up to 25 repos) is a breakdown, not a replacement for that total. Use `--json` to keep a timestamped reading. The remaining figure is a difference between profile numbers, **not** a recommended number of new Git commits. If eligible work has just landed, re-run this same read-only command after indexing rather than repushing or changing dates. If a discrepancy persists after 24 hours, check the resolved author and default-branch ancestry before contacting GitHub Support with the merged PR and both readings.

## See the result without waiting for the clock

The [Actions page](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml) lists each run. A manual **Run workflow** on `main` is an optional **full rehearsal**, never a second push: it really creates the day’s commits in runner storage and runs all pre-push checks. If the date is already in Git history, it does not author it again. Successful verification attaches the actual standalone project as `night-school-YYYY-MM-DD` (14 days). On storyboard nights there is also a `motion-sample-YYYY-MM-DD` artifact with a real browser-encoded and decoded WebM, its storyboard and captions; no media binaries are committed. `evening-handoff` (30 days) and the job summaries distinguish selection, authoring, verification, push and PR. Inspect the first failed job and compare its candidate SHA with the remote; a failed final confirmation is not proof that no push occurred. GitHub Actions availability and repository policies still apply.

`git fetch --no-tags origin && make evening-plan` is an optional read-only inspection. It is **not** required to run the studio. The previous draft-release stager was retired after confirming its inventory was empty; no old release assets were deleted. `make evening-stage` is no longer part of the workflow.
