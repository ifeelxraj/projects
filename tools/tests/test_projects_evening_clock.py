"""Regression tests for the Actions cron and the edition it is allowed to publish."""

from datetime import datetime, timezone
from pathlib import Path
import re
import unittest

from tools.studio.clock import IST, edition_day
from tools.projects_evening_batch import REPO, SIZES, choose_size

WORKFLOW = Path(__file__).resolve().parents[2] / ".github/workflows/evening-commit-push.yml"


class EveningClockTests(unittest.TestCase):
    def test_configured_daily_timers_in_delhi(self):
        # Parse the small cron subset this workflow uses; no PyYAML or system TZ required.
        schedules = re.findall(r"^    - cron: '([^']+)'", WORKFLOW.read_text(), re.M)
        slots = []
        for schedule in schedules:
            minute, hours, *days = schedule.split()
            self.assertEqual(days, ["*", "*", "*"])
            bounds = [int(h) for h in hours.split("-")]
            for hour in range(bounds[0], bounds[-1] + 1):
                instant = datetime(2030, 6, 1, hour, int(minute), tzinfo=timezone.utc)
                slots.append(instant.astimezone(IST).strftime("%H:%M"))
                self.assertEqual(edition_day(instant, scheduled=True), "2030-06-01")
        self.assertEqual(slots, ["20:00", "20:45", "21:45", "22:45", "23:45"])

    def test_new_year_midnight_and_late_timers_keep_the_last_due_edition(self):
        for stamp, expected, preview in [
            ("2030-12-31T14:29:59+00:00", "2030-12-30", "2030-12-31"),
            ("2030-12-31T14:30:00+00:00", "2030-12-31", "2030-12-31"),
            ("2030-12-31T18:30:00+00:00", "2030-12-31", "2031-01-01"),
            ("2031-01-01T19:59:59+05:30", "2030-12-31", "2031-01-01"),
            ("2031-01-01T20:00:00+05:30", "2031-01-01", "2031-01-01"),
        ]:
            with self.subTest(stamp=stamp):
                instant = datetime.fromisoformat(stamp)
                self.assertEqual(edition_day(instant, scheduled=True), expected)
                self.assertEqual(edition_day(instant, scheduled=False), preview)
        with self.assertRaises(ValueError):
            edition_day(datetime(2030, 1, 1), scheduled=True)

    def test_all_attempts_for_an_evening_keep_one_allowed_size(self):
        self.assertEqual(SIZES, (100, 150, 200, 250, 300))
        times = ["2030-06-01T14:30", "2030-06-01T18:15", "2030-06-02T03:10"]
        counts = {
            choose_size(REPO, edition_day(datetime.fromisoformat(t + "+00:00"), scheduled=True))
            for t in times
        }
        self.assertEqual(len(counts), 1)
        self.assertTrue(counts.issubset(SIZES))
