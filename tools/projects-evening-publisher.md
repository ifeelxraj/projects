# The 8 PM commit publisher

**Every day at 20:00 UTC**, the [Evening commit push workflow](../.github/workflows/evening-commit-push.yml) runs from `main`. It needs no issue, comment, chat message, approval from this assistant, or running Arena session to start. GitHub can delay cron jobs; publication follows the checks, not necessarily at exactly 20:00:00.

## What happens each evening?

- If at least 100 **real, already-authored** commits are ready, the job chooses a batch size from **100, 150, 200, 250, 300**, limited to sizes the outbox can fill. For example, with 224 ready the choices are 100, 150 or 200. With 300+ all five are possible. The choice is pseudo-random, seeded by repository and UTC day so a retry with the same backlog cannot reroll it.
- The oldest commits in that one linear history go first. If only 37 are ready, all 37 stay queued. No timestamps, counters, dummy files or empty commits are generated to make up a shortfall. **This schedules pushing, not an AI coding session.** It does not guarantee 100–300 new contributions appear every day.
- The selected prefix must contain nonempty, conventional commits. The runner tests its prospective integration with `main` using `make verify` and the Chromium suite, with no write credentials exposed to the queued code. Unexpected branches, competing histories, control-file changes or a failing test stop publication.
- It reserves the day and fast-forwards **only** `arena/b0d3de78-projects`, keeping original commit hashes, authors and dates. It opens a PR to `main`, explicitly dispatches Project checks at the pushed head (bot pushes alone may not trigger CI), and merges that exact head without squashing **only after green checks**. No direct push to `main`, force-push, automatic review approval or branch-protection bypass.

## How real work reaches the outbox

Contributors or coding agents work and commit normally on the assigned branch. Run the affected checks **before each commit**. When a clean local range is ready for evening delivery, use **`make evening-stage` instead of `git push`**. This is an authoring step, not a nightly trigger; the repository owner does not need to run it to start the clock.

The staging command runs `make verify`, confirms the published tip has not moved, and uploads the original Git objects into the repository's **draft** `evening-commit-outbox` release. It initializes that draft when first needed. Bundles are named by tip SHA and never overwritten. A producer can append to a short queue by staging a longer range containing the previous tip. Queue only reviewed code, tests and docs—never credentials, local notebooks or private photos. Do not publish the draft. Changes to publication controls go through an ordinary checked PR instead.

To inspect without publishing:

```sh
git fetch --no-tags origin
make evening-plan
```

The Actions **Run workflow** button is also preview-only. Rerunning a previous workflow cannot publish a second batch. No personal access token, stored user password, external AI key or repository-setting change is part of this setup.

## Checking a result

Look at **Actions → Evening commit push**. The job summary and `evening-handoff` artifact (`logs/YYYY-MM-DD.md`) record selection, publication and delivery separately. A no-work night produces no repository commit or PR comment.

Before a push, a write-once `batch-YYYY-MM-DD.json` asset reserves the exact `from` and `to` SHAs. If something fails, compare those SHAs with the assigned remote ref and inspect the first failed job. A reservation alone does **not** claim the push succeeded. Unpushed objects remain in the draft. If publication succeeded but repository rules disallow bot PR creation or merging, the commits stay on the branch and `main` is unchanged. The workflow reports the block; it does not weaken protections or request credentials. GitHub Actions availability, existing token permissions and repository policies still apply.
