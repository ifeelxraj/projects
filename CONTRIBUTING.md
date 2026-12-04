# Daily contributor run

## Start from the checkout, not a quota

```sh
python3 tools/projects_daily_brief.py
start=$(git rev-parse HEAD)
branch=$(git branch --show-current)
```

The brief reads the index, current branch and working tree, recent commits,
yesterday's UTC history, and the latest relevant handoffs. It does not fetch,
write files, or make commits. History may be incomplete in a shallow checkout.
Keep the starting revision for this run's count. If there is an unfinished
change, understand it before editing; never discard someone else's work.

## Work one project at a time

- Finish the active project first. When it is complete, give the next project
  its own directory and a README with setup and usage. General-purpose programs belong
  in `projects/<name>/`; a Between Us couples space belongs in `long-distance/<space>/`.
- Register it in the root table: local project link in the `Project` column,
  current state in the `Status` column. Run `python3 tools/projects_catalog_check.py`.
- Follow the agreed run target, never a counter at the expense of real work. A
  feature, a boundary-case test, or a verified example can stand on its own.
  Make each small change runnable, review its diff, and use a descriptive
  `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, or `chore:` subject.
- Before each commit, run the affected project's checks and exercise the
  behavior. General-purpose projects support `make -C projects/<name> test`;
  `make couples-test couples-demo` covers the web collection without an install. From the root,
  `make test` runs every project, the index checker, contributor-tool tests, and
  the export-to-slots integration tests. Stage specific paths and inspect
  `git diff --cached --check` and the staged diff. Keep credentials, personal
  data, caches and binaries out of Git.
- Use actual work times. Do not backdate, rewrite, force-push, or generate a
  batch of cosmetic changes to meet the target.

## Name files for readers browsing GitHub

Use the project name **and** the file's job. For example, use
`slot_finder_calendar_reader.py` rather than `reader.py`, and
`test_slot_finder_calendar_import.py` for its tests. Keep `test_` first so
automatic test discovery still works. Use the project slug in launcher, example
and supplementary guide names, such as `csv-cleaner-stock-demo.sh`.

Keep conventional files (`README.md`, `Makefile`, `__init__.py`, `__main__.py`)
and dated logs under their expected names. Shared maintenance scripts use
`projects_`; an example connecting two projects names both. When renaming a
file, update imports, sample commands, CI paths and links in the same change.
Give each project README a short “where to start reading” section.

## Adding a couples space

Use the collection's shared design and date/storage helpers. Include a short setup/usage and privacy guide next to the code, register the real page in `long-distance/shared/between_us_spaces.mjs`, and explicitly allow its public folder in `long-distance/server/between_us_static.mjs`. Keep private tools and fixtures off the public routes. Add the app to both guide tables. Update the hub's no-script fallback. Mobile and route checks walk the registry; a new public surface should also have its own focused browser handoff.

Put model and HTTP regressions in `long-distance/tests/*.spec.mjs`; the no-install Node suite discovers them. Add realistic, synthetic browser flows in the [separate UI suite](long-distance/browser-tests/). Avoid actual photos, health notes, live room tokens, provider accounts or external streams in CI.

## Stop or hand off

On a failed check, Git error, auth problem or rate limit, **stop**. Append the
reason, what was verified, the actual count (even zero) and a recovery step to
`logs/YYYY-MM-DD.md` using the UTC date. Leave the work intact; don't work around
the failure or create filler commits.

At a successful handoff, run `make verify` (tests, UBSan and executable demos),
update project status, and append
a run section to the same daily file. Record what shipped, tests, and a specific
next step. Use `git rev-list --count "$start..HEAD"` rather than counting other
people's commits from the calendar. State whether the handoff commit is included
and verify the final count after committing it. Push only the assigned branch
(`git push origin "$branch"`), without rewriting history.

Project checks remain read-only. The separate [hosted evening studio](tools/projects-evening-publisher.md) prepares and verifies projects ahead of the 20:00 IST (14:30 UTC) push gate, with idempotent catch-up checks and a restricted recovery wake-up. It needs **no manual staging**. Its daily edition belongs in `nightly/YYYY-MM-DD/`, its permitted commits stay inside the evening shelf, and it refuses to incorporate unfinished contributor work. Changes to the studio itself go through an ordinary checked PR. The daily commit budget applies to the hosted activity deck, not to setup changes or human contributors.

For a contribution-count handoff, distinguish the Git author from the committer, pusher and PR author. Check the actual account resolution, keep generated work labelled, and report whether the original commits reached `main` without squashing. Measure the personal commit count separately from all activity in a calendar square. Do not rewrite earlier bylines or report a branch push as a default-branch landing. See the [studio attribution and handoff guide](tools/projects-evening-publisher.md#will-this-show-on-the-owners-profile).

For a new [Fieldwork topic](tools/projects-evening-publisher.md#the-topic-rotation), extend the reviewed catalog, case maker and independent local evaluation engine in `tools/studio/fieldwork/`. Supply substantive correct and near-miss fixtures, reference tests, and an offline browser exercise. Keep the generated eight-file layout and publisher path audit intact. Do not add credentials, unreviewed model code, message delivery, system/file manipulation, or live reconnaissance to the author.

When the request is “N **more** on my profile”, save a pre-work personal reading with `python3 tools/projects_profile_credit.py LOGIN YYYY-MM-DD --json > before.json` outside tracked files. After landing, use the **same** login/date and `--baseline before.json --increase N`. This measures a change between observations, not causation, and it may change as GitHub indexes work. The daily reporter cannot compare different dates or rolling annual windows; use matching API intervals for longer periods. Only use `--goal` for an **absolute** total.
