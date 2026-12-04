"""Offline regressions, including an actual authored bundle and a disposable bare remote."""

from datetime import date, datetime, timedelta
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from tools import projects_evening_batch as evening
from tools.studio import author, editions
from tools.studio.clock import require_due


class EditionTests(unittest.TestCase):
    def test_reviewed_byline_cutover_does_not_relabel_bot_only_editions(self):
        bot = ("github-actions[bot]", "41898282+github-actions[bot]@users.noreply.github.com")
        owner = ("ifeelxraj", "219891579+ifeelxraj@users.noreply.github.com")
        self.assertEqual(evening.author_for("2026-12-02"), bot)
        self.assertEqual(evening.note_for("2026-12-02"), "")
        self.assertEqual(evening.author_for("2026-12-03"), owner)
        self.assertIn("automatically", evening.note_for("2026-12-03"))

    def test_day_selects_from_all_five_targets_without_any_backlog(self):
        sizes = set()
        for i in range(365):
            day = (date(2030, 1, 1) + timedelta(days=i)).isoformat()
            size = evening.choose_size(evening.REPO, day)
            self.assertEqual(size, evening.choose_size(evening.REPO, day))
            sizes.add(size)
        self.assertEqual(sizes, set(evening.SIZES))

    def test_every_family_builds_a_portable_maximum_size_project(self):
        with TemporaryDirectory() as tmp:
            for kind in editions.FAMILIES:
                with self.subTest(kind=kind):
                    meta, cards = editions.generate("2030-01-01", 300, [], family=kind)
                    self.assertEqual((meta["kind"], len(cards)), (kind, 300))
                    dest = Path(tmp) / kind
                    author.render(dest, meta, cards)
                    author.checked(dest)
                    if kind == "planner":
                        with (dest / "cards.js").open("a") as out:
                            out.write(author.card_line(cards[0]))
                        with self.assertRaises(subprocess.CalledProcessError):
                            subprocess.run(
                                ["node", str(dest / "check.cjs")],
                                stdout=subprocess.DEVNULL,
                                stderr=subprocess.DEVNULL,
                                check=True,
                            )

    def test_no_recycled_rules_or_exhausted_manual_idea_queue(self):
        prior = [
            dict(name=p["name"], day="past", fingerprint=editions.identity("planner", p))
            for p in json.loads((editions.HERE / "briefs.json").read_text())
        ]
        m1, _ = editions.generate("2030-01-04", 3, prior, family="planner")
        self.assertEqual(m1["kind"], "agenda")
        # Force the identical seed and title proposals, but not the same date marker.
        m2, _ = editions.generate(
            "2030-01-04", 3, [*prior, {**m1, "day": "past"}], family="planner"
        )
        self.assertNotEqual(m1["fingerprint"], m2["fingerprint"])
        self.assertNotEqual(editions.compile_js(m1), editions.compile_js(m2))
        with self.assertRaisesRegex(ValueError, "already exists"):
            editions.generate("2030-01-04", 3, [m1])


class PublicationTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.space = Path(tmp.name)
        self.repo = self.space / "author"
        self.repo.mkdir()
        self.git("init", "-q", "-b", evening.BRANCH)
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.invalid")
        (self.repo / "nightly").mkdir()
        # Fixture stays independent of how many real projects have since been published.
        (self.repo / "nightly/README.md").write_text(
            "# Test shelf\n\n| IST edition | Project | Kind |\n| --- | --- | --- |\n"
        )
        self.git("add", "nightly/README.md")
        self.git("commit", "-qm", "Initial shelf")
        self.base = self.git("rev-parse", "HEAD")
        for ref in (evening.BRANCH, "main"):
            self.git("update-ref", "refs/remotes/origin/" + ref, self.base)

    def git(self, *args):
        return evening.git(*args, cwd=self.repo)

    def test_real_author_export_verify_fast_forward_and_duplicate_day(self):
        day = next(
            f"2030-01-{i:02}"
            for i in range(1, 32)
            if evening.choose_size(evening.REPO, f"2030-01-{i:02}") == 100
        )
        result = evening.plan(self.repo, evening.REPO, day)
        remote = self.space / "remote.git"
        self.git("clone", "--bare", "-q", str(self.repo), str(remote))
        verified = self.space / "publish"
        self.git("clone", "--no-local", "-q", str(remote), str(verified))
        batch = self.space / "bundle"
        made = evening.build(self.repo, batch, result)
        self.assertEqual(made["count"], 100)
        self.assertEqual(made["author_login"], "ifeelxraj")
        self.assertEqual(evening.git("rev-parse", evening.BRANCH, cwd=remote), self.base)
        head = made["head"]
        metadata = self.git(
            "log",
            "--format=%an|%ae|%cn|%ce|%(trailers:key=Co-authored-by,valueonly)",
            f"{self.base}..{head}",
        )
        name, email = evening.author_for(day)
        self.assertEqual(
            set(metadata.splitlines()), {f"{name}|{email}|{evening.BOT_NAME}|{evening.BOT_EMAIL}|"}
        )
        self.assertEqual(self.git("show", "-s", "--format=%b", head), evening.note_for(day))

        def pub(*args):
            return evening.git(*args, cwd=verified)

        pub("fetch", "--quiet", str(batch / "batch.bundle"), evening.REF)
        self.assertEqual(pub("rev-parse", "FETCH_HEAD"), head)
        evening.audit(verified, self.base, head, day, 100)
        self.assertEqual(pub("rev-list", "--count", self.base + ".." + head), "100")
        pub("update-ref", "refs/heads/" + evening.BRANCH, head, self.base)
        pub("push", "-q", "origin", evening.BRANCH)
        self.assertEqual(pub("ls-remote", "--heads", "origin", evening.BRANCH).split()[0], head)
        self.git("update-ref", "refs/remotes/origin/" + evening.BRANCH, head)
        self.assertEqual(evening.plan(self.repo, evening.REPO, day)["count"], 0)
        self.assertEqual(len(author.history(self.repo)), 1)
        # Green, studio-only unmerged work can continue even where bot PR creation is disabled.
        with self.assertRaises(evening.Blocked):
            evening.plan(self.repo, evening.REPO, "2030-02-02", lambda *_: False)
        self.assertIn(
            evening.plan(self.repo, evening.REPO, "2030-02-02", lambda *_: True)["count"],
            evening.SIZES,
        )
        # Same parent, bytes and subject. Only change who receives credit or whether
        # automation is disclosed: all these substitutions must fail independently.
        msg = self.git("show", "-s", "--format=%s", head)
        provenance = evening.note_for(day)
        for author_name, committer_name, email_a, email_c, body in [
            (evening.BOT_NAME, evening.BOT_NAME, evening.BOT_EMAIL, evening.BOT_EMAIL, provenance),
            (name, name, email, email, provenance),
            (name, evening.BOT_NAME, "unlinked@example.invalid", evening.BOT_EMAIL, provenance),
            (name, evening.BOT_NAME, email, evening.BOT_EMAIL, ""),
            (
                name,
                evening.BOT_NAME,
                email,
                evening.BOT_EMAIL,
                provenance + "\n\nUnreviewed byline",
            ),
        ]:
            with self.subTest(
                author=author_name, committer=committer_name, email=email_a, note=body
            ):
                alternate = subprocess.check_output(
                    [
                        "git",
                        "commit-tree",
                        head + "^{tree}",
                        "-p",
                        head + "^",
                        "-m",
                        msg,
                        "-m",
                        body,
                    ],
                    cwd=self.repo,
                    env={
                        **os.environ,
                        "GIT_AUTHOR_NAME": author_name,
                        "GIT_AUTHOR_EMAIL": email_a,
                        "GIT_COMMITTER_NAME": committer_name,
                        "GIT_COMMITTER_EMAIL": email_c,
                    },
                    text=True,
                ).strip()
                with self.assertRaisesRegex(evening.Blocked, "attribution"):
                    evening.audit(self.repo, self.base, alternate, day, 100)
        # The audit also catches a substitution of the last real activity with an empty commit.
        parent = self.git("rev-parse", "HEAD^")
        bad = subprocess.check_output(
            ["git", "commit-tree", parent + "^{tree}", "-p", parent, "-m", "feat(planner): empty"],
            cwd=self.repo,
            text=True,
        ).strip()
        with self.assertRaises(evening.Blocked):
            evening.audit(self.repo, self.base, bad, day, 100)

    def test_unrelated_unmerged_change_holds_then_a_later_timer_can_plan_after_merge(self):
        f = self.repo / "precious.txt"
        f.write_text("do not overwrite\n")
        self.git("add", "precious.txt")
        self.git("commit", "-qm", "fix: human work")
        self.git(
            "update-ref", "refs/remotes/origin/" + evening.BRANCH, self.git("rev-parse", "HEAD")
        )
        day = "2030-02-02"
        with self.assertRaisesRegex(evening.Blocked, "unfinished or unchecked"):
            evening.plan(self.repo, evening.REPO, day, lambda *_: True)
        # The hosted failure should leave a useful explanation in the handoff, even
        # if the operator cannot download the raw Actions logs. No network needed.
        report = self.space / "outputs"
        self.git("remote", "add", "origin", "https://github.com/" + evening.REPO)
        held = subprocess.run(
            [sys.executable, evening.__file__, "plan"],
            cwd=self.repo,
            env={
                **os.environ,
                "GITHUB_EVENT_NAME": "schedule",
                "GITHUB_ACTIONS": "true",
                "GITHUB_OUTPUT": str(report),
            },
            text=True,
            capture_output=True,
        )
        self.assertNotEqual(held.returncode, 0)
        self.assertIn("::error title=Evening publication held::", held.stdout)
        self.assertIn("count=0", report.read_text())
        self.assertIn("state=Assigned head has unfinished or unchecked work", report.read_text())
        # Model a reviewed PR landing on main while the branch stays put.
        approved = subprocess.check_output(
            ["git", "commit-tree", "HEAD^{tree}", "-p", self.base, "-p", "HEAD", "-m", "Merge PR"],
            cwd=self.repo,
            text=True,
        ).strip()
        self.git("update-ref", "refs/remotes/origin/main", approved)
        result = evening.plan(self.repo, evening.REPO, day)
        self.assertEqual(result["count"], evening.choose_size(evening.REPO, day))
        self.assertEqual(result["base"], self.git("rev-parse", "HEAD"))

    def test_delayed_timer_can_prepare_tonight_only_after_the_previous_day_is_covered(
        self,
    ):
        at = datetime.fromisoformat("2026-12-02T13:53:54+00:00")  # actual 19:23 IST incident

        def target(event):
            return evening.target_day(self.repo, at, event)

        self.assertEqual(target("schedule"), "2026-12-01")
        path = self.repo / "nightly/2026-12-01/README.md"
        path.parent.mkdir()
        path.write_text("a prior edition")
        self.git("add", "nightly")
        self.git("commit", "-qm", "publish yesterday")
        self.git("update-ref", "refs/remotes/origin/main", self.git("rev-parse", "HEAD"))
        self.assertEqual(target("schedule"), "2026-12-02")
        self.assertEqual(target("workflow_dispatch"), "2026-12-02")
        self.assertEqual(target("repository_dispatch"), "2026-12-01")
        at = datetime.fromisoformat("2026-12-02T14:30:00+00:00")
        self.assertEqual(target("repository_dispatch"), "2026-12-02")
        at = datetime.fromisoformat("2026-12-03T01:00:00+05:30")
        self.assertEqual(target("schedule"), "2026-12-02")
        self.assertEqual(target("repository_dispatch"), "2026-12-02")
        self.assertEqual(target("workflow_dispatch"), "2026-12-03")

    def test_independent_clock_can_prepare_but_cannot_override_the_edition_or_the_gate(self):
        at = datetime.fromisoformat("2026-12-04T19:25:00+05:30")

        def target(instant, event="repository_dispatch", action="evening-studio-clock"):
            return evening.target_day(self.repo, instant, event, action)

        self.assertEqual(target(at), "2026-12-03")  # do not skip missing Thursday
        marker = self.repo / "nightly/2026-12-03/README.md"
        marker.parent.mkdir()
        marker.write_text("test delivery\n")
        self.git("add", "nightly")
        self.git("commit", "-qm", "covered Thursday")
        self.git(
            "update-ref", "refs/remotes/origin/" + evening.BRANCH, self.git("rev-parse", "HEAD")
        )
        self.assertEqual(target(at), "2026-12-04")
        self.assertEqual(target(at), target(at, "schedule"))
        with self.assertRaisesRegex(ValueError, "not the currently due"):
            require_due(target(at), at)
        for action in [None, "evening-studio-recover", "something-else"]:
            self.assertEqual(target(at, action=action), "2026-12-03")
        self.assertEqual(target(at.replace(hour=18)), "2026-12-03")
        fallback = at.replace(hour=20, minute=5)
        self.assertEqual(target(fallback), "2026-12-04")
        require_due(target(fallback), fallback)
        after_midnight = at.replace(day=5, hour=1)
        self.assertEqual(target(after_midnight), "2026-12-04")
        self.assertEqual(target(after_midnight, "workflow_dispatch"), "2026-12-05")

    def test_early_green_and_all_day_retry_share_the_history_marker(self):
        # Mirror the December 4 incident with a local history, not a simulated push time.
        def mark(day):
            path = self.repo / f"nightly/{day}/README.md"
            path.parent.mkdir(parents=True)
            path.write_text("Recorded edition")
            self.git("add", "nightly")
            self.git("commit", "-qm", "Record test edition")
            for ref in ["main", evening.BRANCH]:
                self.git("update-ref", "refs/remotes/origin/" + ref, self.git("rev-parse", "HEAD"))

        def candidate(stamp):
            instant = datetime.fromisoformat(stamp)
            day = evening.target_day(self.repo, instant, "schedule")
            return evening.plan(self.repo, evening.REPO, day)

        mark("2026-12-03")
        for stamp in ["08:24:45", "08:34:53", "08:41:38", "09:41:28"]:
            result = candidate("2026-12-04T" + stamp + "+00:00")
            self.assertEqual((result["day"], result["count"]), ("2026-12-03", 0))
        due = "2026-12-04T14:53:00+00:00"  # The new 20:23 IST coverage slot
        self.assertEqual(candidate(due)["count"], 250)
        mark("2026-12-04")
        for t in [due, "2026-12-05T00:23:00+05:30", "2026-12-05T12:23:00+05:30"]:
            self.assertEqual((candidate(t)["day"], candidate(t)["count"]), ("2026-12-04", 0))

    def test_dirty_or_wrong_count_cannot_start_authoring(self):
        day = "2030-02-02"
        result = evening.plan(self.repo, evening.REPO, day)
        with self.assertRaises(evening.Blocked):
            evening.build(self.repo, self.space / "out", {**result, "count": 3})
        (self.repo / "untouched").write_text("my work")
        with self.assertRaises(evening.Blocked):
            evening.build(self.repo, self.space / "out", result)
        self.assertEqual(self.git("rev-parse", "HEAD"), self.base)
