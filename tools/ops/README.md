# Optional second clock for the 8 PM studio

**No laptop or VPS?** The [managed cloud setup](managed-clock.md) has a browser-only scheduler and an importable clock. The native GitHub publisher already runs remotely. Use an independent clock if [GitHub's timers](../projects-evening-publisher.md) repeatedly start late. Below is the alternative for people who **already have** an always-on Linux host. Merging these files does not activate an external schedule.

The clock makes one fixed, authenticated GitHub API request. At **19:25 Asia/Kolkata (13:55 UTC)** it asks the reviewed workflow on `main` to prepare tonight's edition. At **20:05 (14:35 UTC)** it wakes the same planner as a fallback. The host does not clone the repository to compile a project, set a date, sign a commit, push a Git ref or merge a PR. A response accepting the request is **not** a delivered batch.

### Install on a trusted Linux host with a systemd user manager

1. Use a dedicated user with `gh` installed at `/usr/bin/gh` and already authorized to send repository dispatches to `ifeelxraj/projects`. Check `gh auth status --hostname github.com` **on that host as that user**. The authentication must be available to the non-interactive user service. For a repository-scoped integration, GitHub requires **Contents: write** for this dispatch endpoint; it is not a read-only permission. Do not put secrets in the service file, crontab, checkout or a URL.
2. From a reviewed copy of this repository, install the user units (no `sudo`):

   ```sh
   mkdir -p ~/.config/systemd/user
   install -m 0644 tools/ops/projects-evening-clock.service tools/ops/projects-evening-clock.timer ~/.config/systemd/user/
   systemctl --user daemon-reload
   systemctl --user enable --now projects-evening-clock.timer
   systemctl --user list-timers --all projects-evening-clock.timer
   ```

   This enables a **real delivery wake-up**, not a preview. The user manager must remain running after logout/reboot; ask the host administrator about lingering if needed. The explicit IANA zone is independent of the machine's display time zone. `Persistent=true` catches a missed activation after downtime; it neither guarantees 20:00 nor replays every missed date.
3. To inspect a dispatch, use `journalctl --user -u projects-evening-clock.service`, then look for **Evening studio · independent clock** in [Actions](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml). To turn it off: `systemctl --user disable --now projects-evening-clock.timer`. Disabling a timer doesn't cancel a run already accepted by GitHub.

### Another scheduler

On the same two daily UTC times, a trusted authenticated scheduler can issue the equivalent fixed command. No custom payload or ref is required:

```sh
gh api --hostname github.com --method POST repos/ifeelxraj/projects/dispatches -f event_type=evening-studio-clock
```

Both clocks share the publisher's concurrency group, date marker, read-only build/verification and final time/remote-head checks. A duplicate tick sees the existing edition and does not republish it. An early tick can only prepare tonight inside the bounded preparation window when the previous evening is covered; after 20:00 it checks the latest due evening. A delayed/restarted clock cannot backdate a push. The separate `evening-studio-recover` event stays due-only and **Run workflow** stays preview-only.

**What it cannot fix:** a GitHub API/runner outage, a failed check, or a policy that disallows bot-created PRs. If the handoff confirms only a branch push, an authorized maintainer must open the checked PR and use a normal merge before expecting default-branch profile credit. Do not weaken branch protection or create duplicate commits. See the [profile handoff](../projects-evening-publisher.md#will-this-show-on-the-owners-profile).
