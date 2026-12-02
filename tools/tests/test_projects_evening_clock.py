"""Regression tests for the Actions cron and the edition it is allowed to publish."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import re
import unittest

from tools.studio.clock import (
    IST,
    edition_day,
    opens,
    upcoming,
    require_due,
    wait_until_due,
)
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
                if slots[-1] < "20:00":
                    self.assertEqual(upcoming(instant), "2030-06-01")
                    self.assertEqual(edition_day(instant, scheduled=True), "2030-05-31")
                else:
                    self.assertIsNone(upcoming(instant))
                    self.assertEqual(edition_day(instant, scheduled=True), "2030-06-01")
        self.assertEqual(
            slots,
            ["19:17", "19:43", "20:00", "20:08", "20:45", "21:45", "22:45", "23:45"],
        )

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

    def test_preparation_is_not_permission_to_publish(self):
        day = "2030-01-01"
        zero = opens(day)
        for seconds, expected in [
            (-2701, None),
            (-2700, day),
            (-1, day),
            (0, None),
            (1, None),
        ]:
            with self.subTest(seconds=seconds):
                now = zero + timedelta(seconds=seconds)
                self.assertEqual(upcoming(now), expected)
                if seconds < 0:
                    with self.assertRaisesRegex(ValueError, "not the currently due"):
                        require_due(day, now)
        # A short wake-up doesn't open the gate early. A stale one cannot push tomorrow.
        times = iter([zero - timedelta(seconds=1800), zero - timedelta(seconds=1), zero])
        waits = []
        wait_until_due(day, lambda: next(times), waits.append)
        self.assertEqual(waits, [1800, 1])
        for offset in [timedelta(hours=-1), timedelta(days=1)]:
            with self.assertRaises(ValueError):
                wait_until_due(day, lambda: zero + offset, lambda _: self.fail("should not sleep"))
        wait_until_due(
            day,
            lambda: zero + timedelta(hours=5),
            lambda _: self.fail("late run must not wait"),
        )
        with self.assertRaises(ValueError):
            opens("20300101")
