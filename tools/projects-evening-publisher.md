# The 8 PM UTC project studio

**Nothing has to be staged on a laptop.** At `0 20 * * *` the [Evening project studio](../.github/workflows/evening-commit-push.yml) starts on a GitHub-hosted Ubuntu runner. It authors a standalone couples project, exercises it, and pushes its original commits to `arena/b0d3de78-projects`. GitHub can start cron late; the push follows the checks. Closing Arena, turning off a computer, or not leaving a comment does not stop the job.

## What gets made?

Each project lives in [`nightly/YYYY-MM-DD/`](../nightly/) with setup instructions, executable rules, activities, solution keys and its own `node check.cjs`. Download the folder and open `index.html`—even without a server or internet connection. To share a playable URL, put that folder on a static host. Pushing source to GitHub is **not** a public web deployment.

The author is a **procedural project compiler**, not an open-ended AI agent. It rotates among:

| Project | What changes | How it is checked |
| --- | --- | --- |
| Couples planning desks | A specific useful calculator, e.g. saving for a visit or dividing a picnic bill, with compiled input/output rules. | A worked example, valid input bounds, and enumeration of every choice in each two-person planning challenge. |
| Date-itinerary planners | The studio designs parallel task lists and joint check-ins for an actual activity. Enter both partners’ speeds to get a timed run sheet, total duration and waiting time. | Rejects schedules with previously used critical-path ratios. Replays both partners’ timelines in JS; for the game mode, neither output clue can solve a card alone. |
| Constellation games | A new switch network and a deck of target boards for two players. | Enumerates all 4,096 states and certifies a shortest switch set for each target. |
| Keepsake puzzles | A new move system for arranging seven keepsakes, not just a different title for yesterday’s game. | Reverse search proves reachability; an independent JS search verifies the shortest routes. |

The compiler reads the **published archive**, rejects repeat rule fingerprints and builds a new runnable app. There is a finite set of reviewed basic calculators, but no finite idea queue to refill: later runs compose new itineraries or synthesize new games. No inference service, subscription, model download, personal token or application secret is used.

## Why 100, 150, 200, 250 or 300 commits?

One of those five sizes is selected pseudo-randomly using the repository and UTC date. It does **not** depend on any unpushed commits. The first commit contains a usable, indexed app with its first activity. Each following commit adds one whole playable card: a uniquely solvable planning brief, a target constellation, or a keepsake arrangement with a verified solution. The deck discovers those cards immediately. It is **one project with that many activities**, not a claim to have invented hundreds of separate apps or manually coded features each night. The compiler verifies the complete rendered deck before committing its exact bytes; each addition is checked for whitespace errors as it is staged. No empty commits, backdating, counter-only edits or impersonation. The author is `github-actions[bot]`.

## What runs with permission to write?

1. **Plan** on `main` pins the delivery head, `main`, the day and target. **Author** runs in a disposable checkout with read-only repository permission and no stored Git credentials. It exports a Git bundle without pushing.
2. **Verify** audits the exact linear, nonempty, bot-authored range and its narrow path allowlist, tests the prospective merge with `make verify`, runs the new app’s own checker, and actually solves an activity in Chromium along with the original Between Us browser suite. A broken batch does not ship.
3. **Publish**, only for the first attempt of a scheduled run, fast-forwards the assigned branch after confirming the tested heads and day are still current. The same atomic push that delivers the app records its UTC day in Git history. A duplicate day, retry, conflict or moved branch cannot silently replace a project. No force pushes or pushes to `main`. The write job does not execute the generated code.
4. **Checks** explicitly dispatches Project checks on the pushed SHA (bot pushes need not trigger push CI). **Deliver** opens/reuses a PR and requests a normal unsquashed merge only after green checks. It never approves a review, bypasses protections, or changes repository settings. No nightly PR comments.

A successful **branch push** and a successful **merge to `main`** are different. If repository policy disallows bot PR creation, the verified work is still on the assigned branch and the summary says why there was no PR. Future days can extend unmerged *studio-only* history only after validating every prior batch and confirming successful remote CI at the tip and no failing/pending PR checks. Unfinished human work or failed remote CI stops publication rather than overwriting it.

## See the result without waiting for the clock

The [Actions page](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml) lists each run. A manual **Run workflow** on `main` is an optional **full rehearsal**, never a second push: it really creates the day’s commits in runner storage and runs all pre-push checks. If the date is already in Git history, it does not author it again. Successful verification attaches the actual standalone project as `night-school-YYYY-MM-DD` (14 days). `evening-handoff` (30 days) and the job summaries distinguish selection, authoring, verification, push and PR. Inspect the first failed job and compare its candidate SHA with the remote; a failed final confirmation is not proof that no push occurred. GitHub Actions availability and repository policies still apply.

`git fetch --no-tags origin && make evening-plan` is an optional read-only inspection. It is **not** required to run the studio. The previous draft-release stager was retired after confirming its inventory was empty; no old release assets were deleted. `make evening-stage` is no longer part of the workflow.
