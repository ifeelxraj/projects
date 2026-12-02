"""Exercise the real privileged push command offline, including races at its time gate."""

import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from tools import projects_evening_batch as evening


ROOT = Path(__file__).resolve().parents[2]
PUBLISH = ROOT / "tools/projects_evening_publish.sh"
CLOCK = ROOT / "tools/studio/clock.py"


class GateToPushTests(unittest.TestCase):
    def test_exact_checked_bundle_and_postwait_remote_guards(self):
        # Only these throwaway repositories see our simulated time/branch movement.
        with tempfile.TemporaryDirectory() as tmp:
            area = Path(tmp)
            work = area / "author"
            work.mkdir()

            def git(*args, where=work):
                return evening.git(*args, cwd=where)

            git("init", "-q", "-b", evening.BRANCH)
            git("config", "user.name", "Fixture")
            git("config", "user.email", "fixture@example.invalid")
            (work / "nightly").mkdir()
            (work / "nightly/README.md").write_text(
                "# Shelf\n\n| IST edition | Project | Kind |\n| --- | --- | --- |\n"
            )
            # Test the REAL clock semantics at deterministic instants. Mutating either
            # remote ref in the simulated wait must be noticed *after* that wait.
            c = work / "tools/studio/clock.py"
            c.parent.mkdir(parents=True)
            c.write_text(
                f"""import os,runpy,subprocess,sys
from datetime import timedelta
clock=runpy.run_path({str(CLOCK)!r});action,day=sys.argv[1:];gate=clock['opens'](day)
flag=os.environ.get('SIMULATE','')
if action=='wait':
    times=iter((gate-timedelta(minutes=20),gate))
    def tick(seconds):
        assert seconds==1200
        if flag.startswith('move:'):
            subprocess.run(['git','-C',os.environ['FIXTURE_REMOTE'],'update-ref','refs/heads/'+flag[5:],os.environ['RACER'],os.environ['OLD']],check=True)
    clock['wait_until_due'](day,lambda:next(times),tick)
else:
    clock['require_due'](day,gate+timedelta(days=1 if flag=='stale' else 0))
"""
            )
            git("add", ".")
            git("commit", "-qm", "pinned compiler fixture")
            old = git("rev-parse", "HEAD")
            bare = area / "remote.git"
            checkout = area / "publisher"
            batch = area / "bundle"
            git("clone", "-q", "--bare", str(work), str(bare))
            git("clone", "--no-local", "-q", str(bare), str(checkout))
            day = next(
                f"2030-01-{i:02}"
                for i in range(1, 32)
                if evening.choose_size(evening.REPO, f"2030-01-{i:02}") == 100
            )
            made = evening.build(work, batch, dict(base=old, day=day, count=100))
            head = made["head"]
            # A sibling commit on the private fixture's object database, not part of the batch.
            racer = subprocess.check_output(
                [
                    "git",
                    "-C",
                    str(bare),
                    "-c",
                    "user.name=Fixture",
                    "-c",
                    "user.email=f@example.invalid",
                    "commit-tree",
                    old + "^{tree}",
                    "-p",
                    old,
                    "-m",
                    "concurrent change",
                ],
                text=True,
            ).strip()
            env = {
                **os.environ,
                "OLD": old,
                "MAIN": old,
                "NEW": head,
                "DAY": day,
                "COUNT": "100",
                "BRANCH": evening.BRANCH,
                "RACER": racer,
                "FIXTURE_REMOTE": str(bare),
                "GITHUB_STEP_SUMMARY": str(area / "summary"),
            }
            for reason in ["move:main", "move:" + evening.BRANCH, "stale", ""]:
                with self.subTest(reason=reason):
                    for branch in ["main", evening.BRANCH]:
                        git("update-ref", "refs/heads/" + branch, old, where=bare)
                    result = subprocess.run(
                        ["bash", str(PUBLISH), str(batch / "batch.bundle")],
                        cwd=checkout,
                        env={**env, "SIMULATE": reason},
                        text=True,
                        capture_output=True,
                    )
                    self.assertEqual(
                        result.returncode == 0,
                        not reason,
                        (result.stdout, result.stderr),
                    )
                    if reason.startswith("move:"):
                        self.assertIn("remote head changed", result.stderr)
                    if reason == "stale":
                        self.assertIn("not the currently due", result.stderr)
                    tip = git("rev-parse", evening.BRANCH, where=bare)
                    self.assertEqual(
                        tip,
                        (
                            (racer if reason == "move:" + evening.BRANCH else old)
                            if reason
                            else head
                        ),
                    )
                    self.assertEqual(
                        git("rev-parse", "main", where=bare),
                        racer if reason == "move:main" else old,
                    )
                    self.assertFalse(
                        (checkout / "nightly" / day).exists()
                    )  # no checkout of generated code in publisher
            self.assertEqual(git("rev-list", "--count", old + ".." + head, where=bare), "100")
            self.assertIn("Confirmed 100 commits", (area / "summary").read_text())
