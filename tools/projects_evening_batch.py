#!/usr/bin/env python3
"""Plan, author and audit one Delhi evening project. Only the Actions publish job can push it."""

import argparse
from datetime import date, datetime, timezone
import json
import os
from pathlib import Path
import random
import re
import subprocess
import sys

if __package__:
    from .studio import author as studio
    from .studio.attribution import BOT_NAME, BOT_EMAIL, author_for, note_for
    from .studio.clock import edition_day, observation, upcoming
else:
    from studio import author as studio
    from studio.attribution import BOT_NAME, BOT_EMAIL, author_for, note_for
    from studio.clock import edition_day, observation, upcoming

BRANCH = "arena/b0d3de78-projects"
BASE = "main"
REPO = "ifeelxraj/projects"
SIZES = (100, 150, 200, 250, 300)
REF = "refs/evening/local-candidate"
OID = re.compile(r"[0-9a-f]{40}")


class Blocked(ValueError):
    pass


def git(*args, cwd=None):
    return subprocess.check_output(
        ["git", "-c", "core.hooksPath=/dev/null", *args], cwd=cwd, text=True
    ).strip("\n")


def ancestor(older, newer, cwd):
    status = subprocess.run(
        ["git", "merge-base", "--is-ancestor", older, newer], cwd=cwd
    ).returncode
    if status not in (0, 1):
        raise Blocked("Cannot confirm ancestry; fetch full history.")
    return status == 0


def iso(day):
    if date.fromisoformat(day).isoformat() != day:
        raise Blocked("Expected a canonical edition date.")
    return day


def choose_size(repo, day):
    return random.Random(f"evening-v1:{repo}:{iso(day)}").choice(SIZES)


def audited_files(day):
    return {
        "nightly/README.md",
        *(
            f"nightly/{day}/{f}"
            for f in [*studio.TEMPLATE, "edition.json", "rules.js", "cards.js", "README.md"]
        ),
    }


def audit(root, base, head, day, count):
    """Inspect commit objects, never execute code. Even intermediate commits must be in scope."""
    iso(day)
    if (
        not all(OID.fullmatch(s) for s in (base, head))
        or count not in SIZES
        or not ancestor(base, head, root)
    ):
        raise Blocked("Invalid evening range.")
    if git("ls-tree", "--name-only", base, "--", f"nightly/{day}", cwd=root):
        raise Blocked("The day already exists at the old tip.")
    # One Git process verifies the paths of *each* commit, not just the combined diff.
    rows = git(
        "log",
        "--reverse",
        "--first-parent",
        "--format=%x1e%H %P%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%s%x1f%b%x1d",
        "--numstat",
        "--no-renames",
        f"{base}..{head}",
        cwd=root,
    ).split("\x1e")[1:]
    if len(rows) != count:
        raise Blocked("Commit count does not match the selected size.")
    parent = base
    for n, row in enumerate(rows):
        fields, end, changes = row.partition("\x1d")
        if not end:
            raise Blocked("Missing commit header terminator.")
        chain, name, email, committer, committer_email, subject, body = fields.split("\x1f")
        files = changes.splitlines()
        sha, *parents = chain.split(" ")
        stats = [line.split("\t", 2) for line in files if line]
        paths = {path for added, removed, path in stats}
        if n and [entry[:2] for entry in stats] != [["1", "0"]]:
            raise Blocked("Expected one new complete card, not an edit, deletion or empty commit.")
        allowed = audited_files(day) if n == 0 else {f"nightly/{day}/cards.js"}
        if (
            parents != [parent]
            or (name, email) != author_for(day)
            or (committer, committer_email) != (BOT_NAME, BOT_EMAIL)
            or body.removesuffix("\n") != note_for(day)
            or not subject.startswith("feat(")
            or paths != allowed
        ):
            raise Blocked(
                "Unexpected attribution, parent, subject or project paths in proposed batch."
            )
        parent = sha
    if parent != head:
        raise Blocked("Range head mismatch.")
    modes = git(
        "ls-tree", "-r", head, "--", f"nightly/{day}", "nightly/README.md", cwd=root
    ).splitlines()
    if len(modes) != len(audited_files(day)) or any(
        not m.startswith("100644 blob ") for m in modes
    ):
        raise Blocked("Expected only ordinary, non-executable edition files.")
    pack = git("show", f"{head}:nightly/{day}/cards.js", cwd=root)
    anchor = studio.HEADER
    lines = pack.removeprefix(anchor).splitlines()
    if not pack.startswith(anchor) or len(lines) != count:
        raise Blocked("Project activity count differs from commit count.")
    for line in lines:
        if not line.startswith("NightCards.push(") or not line.endswith(");"):
            raise Blocked("Unexpected activity encoding.")
        card = json.loads(line[len("NightCards.push(") : -2])
        if studio.card_line(card) != line + "\n":
            raise Blocked("Expected only canonical activity data.")
    git("diff", "--check", base, head, cwd=root)


def prior_is_checked(repo, head):
    """Allow ONLY a previously certified studio branch to continue if bot PRs are disabled."""
    cmd = [
        "gh",
        "api",
        "--method",
        "GET",
        f"repos/{repo}/actions/workflows/project-checks.yml/runs",
        "-f",
        "event=workflow_dispatch",
        "-f",
        "branch=" + BRANCH,
        "-f",
        "head_sha=" + head,
        "-F",
        "per_page=1",
    ]
    runs = json.loads(subprocess.check_output(cmd, text=True))["workflow_runs"]
    if not runs or (runs[0]["head_sha"], runs[0]["status"], runs[0]["conclusion"]) != (
        head,
        "completed",
        "success",
    ):
        return False
    prs = json.loads(
        subprocess.check_output(
            [
                "gh",
                "pr",
                "list",
                "--repo",
                repo,
                "--base",
                BASE,
                "--head",
                BRANCH,
                "--state",
                "open",
                "--json",
                "isCrossRepository,headRefOid,statusCheckRollup",
            ],
            text=True,
        )
    )
    for pr in prs:
        if pr["isCrossRepository"] or pr["headRefOid"] != head:
            return False
        if any(
            c.get("conclusion") != "SUCCESS" and c.get("state") != "SUCCESS"
            for c in pr["statusCheckRollup"]
        ):
            return False
    return True


def pending_studio_only(root, repo, main, base):
    """Prove each unmerged day was a complete studio range, not just a similar final tree."""
    common = git("merge-base", main, base, cwd=root)
    ranges, group = [], []
    for line in git(
        "log", "--first-parent", "--reverse", "--format=%H %s", f"{common}..{base}", cwd=root
    ).splitlines():
        sha, subject = line.split(" ", 1)
        if subject.startswith("feat(studio): open "):
            if group:
                ranges.append(group)
            group = []
        group.append(sha)
    if group:
        ranges.append(group)
    if not ranges:
        return False
    for commits in ranges:
        first = commits[0]
        files = git(
            "diff-tree", "--no-commit-id", "--name-only", "-r", first, cwd=root
        ).splitlines()
        dates = [
            m[1]
            for f in files
            if (m := re.fullmatch(r"nightly/(\d{4}-\d\d-\d\d)/edition\.json", f))
        ]
        if len(dates) != 1 or len(commits) != choose_size(repo, dates[0]):
            return False
        audit(root, common, commits[-1], dates[0], len(commits))
        common = commits[-1]
    return common == base


def recorded(root, day, *refs):
    return bool(git("rev-list", "-1", *refs, "--", f"nightly/{iso(day)}", cwd=root))


def target_day(root, instant, event, dispatch_action=None):
    # A recovery wake-up is *only* for the most recently due evening. An ordinary
    # UI dispatch stays a preview. In the warm window any timer can do useful work
    # (even yesterday's very late timer), but never skip a still-missing due day.
    due = edition_day(instant, scheduled=event in ("schedule", "repository_dispatch"))
    # The independent clock has exactly the native timer semantics. The old recovery
    # event still cannot prebuild; neither event supplies the day, count or a Git ref.
    if event == "schedule" or (
        event == "repository_dispatch" and dispatch_action == "evening-studio-clock"
    ):
        next_day = upcoming(instant)
        if next_day and recorded(
            root, due, "refs/remotes/origin/" + BRANCH, "refs/remotes/origin/main"
        ):
            return next_day
    return due


def plan(root, repo, day, checked_head=prior_is_checked):
    iso(day)
    base, main = [git("rev-parse", "refs/remotes/origin/" + r, cwd=root) for r in (BRANCH, BASE)]
    result = dict(
        day=day, base=base, main=main, count=0, state="already published; no second batch"
    )
    if recorded(root, day, base, main):
        return result
    if not ancestor(base, main, root):
        # No ordinary unmerged work is an input. If PR policy left earlier editions on
        # the delivery branch, require scoped bot history AND green remote CI at its tip.
        if not pending_studio_only(root, repo, main, base) or not checked_head(repo, base):
            raise Blocked("Assigned head has unfinished or unchecked work. No studio push.")
    return {**result, "state": "ready to author", "count": choose_size(repo, day)}


def build(root, batch_dir, result):
    day, base, count = result["day"], result["base"], int(result["count"])
    if (
        git("branch", "--show-current", cwd=root) != BRANCH
        or git("rev-parse", "HEAD", cwd=root) != base
        or git("status", "--porcelain", cwd=root)
        or count != choose_size(REPO, day)
    ):
        raise Blocked(
            "Authoring requires a clean disposable assigned checkout at the planned base and count."
        )
    if git("log", "-1", "--format=%H", "--", f"nightly/{day}", cwd=root):
        raise Blocked("Already authored. No new history.")
    # Set only the disposable clone's identity. Never set either Git date.
    git("config", "--local", "user.name", BOT_NAME, cwd=root)
    git("config", "--local", "user.email", BOT_EMAIL, cwd=root)
    meta = studio.author(root, day, count, git)
    head = git("rev-parse", "HEAD", cwd=root)
    audit(root, base, head, day, count)
    batch_dir.mkdir(parents=True, exist_ok=True)
    git("update-ref", REF, head, "0" * 40, cwd=root)
    try:
        git("bundle", "create", str(batch_dir / "batch.bundle"), REF, "^" + base, cwd=root)
        git("bundle", "verify", str(batch_dir / "batch.bundle"), cwd=root)
    finally:
        git("update-ref", "-d", REF, head, cwd=root)
    return {
        **result,
        "head": head,
        "name": meta["name"],
        "kind": meta["kind"],
        "state": "authored and unit-checked",
        "author_login": author_for(day)[0],
    }


def output(result):
    print(json.dumps(result, sort_keys=True))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            for key, value in result.items():
                if "\n" in str(value) or "\r" in str(value):
                    raise Blocked("Unexpected multiline output.")
                print(f"{key}={value}", file=out)


def cli():
    p = argparse.ArgumentParser(description=__doc__)
    cmds = p.add_subparsers(dest="cmd", required=True)
    cmds.add_parser("plan", help="inspect today without changing anything")
    a = cmds.add_parser("author", help="create a checked range in a disposable clone; never push")
    a.add_argument("--worktree", type=Path, required=True)
    a.add_argument("--batch-dir", type=Path, required=True)
    for s in (a, cmds.add_parser("audit")):
        for opt in ("base", "day", "count"):
            s.add_argument("--" + opt, required=True, type=int if opt == "count" else str)
        if s != a:
            s.add_argument("--head", required=True)
    cmds.add_parser("check", help="check the archive and run the newest project")
    args = p.parse_args()
    root = Path.cwd()
    if args.cmd == "check":
        past = studio.history(root)
        if past:
            studio.checked(root / studio.SHELF / past[-1]["day"])
        print(f"Evening shelf OK ({len(past)} editions).")
        return
    if args.cmd == "audit":
        audit(root, args.base, args.head, args.day, args.count)
        return
    if args.cmd == "author":
        if args.worktree.resolve() == Path(__file__).resolve().parents[1]:
            raise Blocked(
                "Use a separate disposable author checkout, not your development checkout."
            )
        output(
            build(
                args.worktree.resolve(),
                args.batch_dir.resolve(),
                dict(day=args.day, base=args.base, count=args.count),
            )
        )
        return
    url = git("remote", "get-url", "origin", cwd=root).removesuffix(".git")
    if url not in (
        f"https://github.com/{REPO}",
        f"git@github.com:{REPO}",
        f"ssh://git@github.com/{REPO}",
    ):
        raise Blocked("The publisher is scoped to " + REPO)
    instant = datetime.now(timezone.utc)
    receipt = observation(instant)
    day = target_day(
        root,
        instant,
        os.environ.get("GITHUB_EVENT_NAME"),
        os.environ.get("STUDIO_DISPATCH_ACTION"),
    )
    try:
        result = plan(root, REPO, day)
    except Blocked as err:
        # Surface the safety stop in the handoff/Actions UI, not only the raw job log.
        output(dict(**receipt, day=day, count=0, state=str(err)))
        if os.environ.get("GITHUB_ACTIONS") == "true":
            print(f"::error title=Evening publication held::{err}")
        raise
    output({**result, **receipt})


if __name__ == "__main__":
    try:
        cli()
    except (OSError, ValueError, subprocess.CalledProcessError) as err:
        sys.exit(f"Evening studio stopped: {err}")
