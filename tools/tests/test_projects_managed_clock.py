"""Offline contracts at both ends of the optional, managed clock; no provider credentials."""

from datetime import date, datetime, time, timezone
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from textwrap import dedent
import unittest
from zoneinfo import ZoneInfo

from tools.projects_evening_batch import REPO
from tools.studio.clock import edition_day, upcoming

ROOT = Path(__file__).resolve().parents[2]
RELAY = ROOT / ".github/workflows/evening-cloud-clock.yml"
TEMPLATE = ROOT / "tools/ops/projects-evening-cloud-clock.json"


class ManagedClockTests(unittest.TestCase):
    def test_cloud_template_wakes_at_the_two_delhi_times_without_exporting_an_account(self):
        template = json.loads(TEMPLATE.read_text())
        self.assertFalse(template["active"])
        clock, request = template["nodes"]
        self.assertEqual(clock["type"], "n8n-nodes-base.scheduleTrigger")
        zone = ZoneInfo(template["settings"]["timezone"])
        ticks = []
        day = date(2030, 1, 2)
        for rule in clock["parameters"]["rule"]["interval"]:
            self.assertEqual(rule["field"], "cronExpression")
            second, minute, hour, *repeat = rule["expression"].split()
            self.assertEqual(repeat, ["*", "*", "*"])
            ticks.append(datetime.combine(day, time(int(hour), int(minute), int(second)), zone))
        self.assertEqual(
            [t.astimezone(timezone.utc).strftime("%H:%M:%S") for t in ticks],
            ["13:55:00", "14:35:00"],
        )
        self.assertEqual(upcoming(ticks[0]), day.isoformat())
        self.assertEqual(edition_day(ticks[1], scheduled=True), day.isoformat())
        self.assertEqual(
            template["connections"][clock["name"]]["main"],
            [[{"node": request["name"], "index": 0, "type": "main"}]],
        )
        self.assertNotIn("credentials", request)
        p = request["parameters"]
        self.assertEqual(p["method"], "POST")
        self.assertEqual(
            p["url"],
            f"https://api.github.com/repos/{REPO}/actions/workflows/{RELAY.name}/dispatches",
        )
        self.assertEqual(json.loads(p["jsonBody"]), {"ref": "main"})
        self.assertEqual(p["nodeCredentialType"], "githubApi")
        self.assertFalse(p["options"]["redirect"]["redirect"]["followRedirects"])
        self.assertEqual(
            {h["name"].lower() for h in p["headerParameters"]["parameters"]},
            {"accept", "user-agent"},
        )

    def test_real_relay_shell_sends_only_the_fixed_clock_event_and_fails_on_rejection(self):
        text = RELAY.read_text()
        self.assertIn("workflow_dispatch: {}", text)
        for guard in (
            f"github.repository == '{REPO}'",
            "github.ref == 'refs/heads/main'",
            "github.run_attempt == '1'",
        ):
            self.assertIn(guard, text)
        self.assertNotIn("uses:", text)  # especially no candidate checkout with a write token
        self.assertNotIn("client_payload", text)
        command = dedent(text.split("        run: |\n", 1)[1])
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            gh = home / "gh"
            gh.write_text('#!/bin/sh\nprintf "%s\\n" "$@" >> "$ARGS"\nexit "$CODE"\n')
            gh.chmod(0o700)
            for code in [0, 1]:
                args, summary = home / f"args{code}", home / f"summary{code}"
                summary.touch()
                result = subprocess.run(
                    ["bash", "-c", command],
                    cwd=home,
                    env={
                        "PATH": f"{home}:{os.defpath}",
                        "ARGS": str(args),
                        "CODE": str(code),
                        "GITHUB_STEP_SUMMARY": str(summary),
                    },
                    check=False,
                )
                self.assertEqual(result.returncode, code)
                self.assertEqual(
                    args.read_text().splitlines(),
                    [
                        "api",
                        "--hostname",
                        "github.com",
                        "--method",
                        "POST",
                        f"repos/{REPO}/dispatches",
                        "-f",
                        "event_type=evening-studio-clock",
                    ],
                )
                if code:
                    self.assertEqual(summary.read_text(), "")
                else:
                    self.assertIn("not a confirmed push", summary.read_text())
