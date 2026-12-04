"""Regression tests for the Actions cron and the edition it is allowed to publish."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import re
import unittest
from zoneinfo import ZoneInfo

from tools.studio.clock import (
    IST,
    edition_day,
    opens,
    observation,
    upcoming,
    require_due,
    wait_until_due,
)
from tools.projects_evening_batch import REPO, SIZES, choose_size

WORKFLOW = Path(__file__).resolve().parents[2] / ".github/workflows/evening-commit-push.yml"


class EveningClockTests(unittest.TestCase):
    def test_configured_daily_timers_in_delhi(self):
        # Match each real entry with its own IANA zone. Reject an implicit zone.
        source = WORKFLOW.read_text()
        rules = re.findall(r"^    - cron: '([^']+)'\n      timezone: '([^']+)'$", source, re.M)
        self.assertEqual(len(rules), source.count("    - cron:"))
        self.assertEqual(len(rules), 6)
        groups = {"Asia/Kolkata": [], "Etc/UTC": []}
        for expression, zone in rules:
            minute, hours, *days = expression.split()
            self.assertEqual(days, ["*", "*", "*"])
            for span in hours.split(","):
                bounds = [int(h) for h in span.split("-")]
                for h in range(bounds[0], bounds[-1] + 1):
                    instant = datetime(2030, 6, 1, h, int(minute), tzinfo=ZoneInfo(zone))
                    local = instant.astimezone(IST)
                    groups[zone].append(local)
                    if zone == "Asia/Kolkata":
                        self.assertEqual(
                            upcoming(instant), "2030-06-01" if local.hour < 20 else None
                        )
                        if local.hour < 20:
                            with self.assertRaises(ValueError):
                                require_due("2030-06-01", instant)
                        else:
                            require_due("2030-06-01", instant)
        self.assertEqual(
            [t.strftime("%H:%M") for t in groups["Asia/Kolkata"]],
            ["19:17", "19:43", "20:00", "20:08", "20:45", "21:45", "22:45", "23:45"],
        )
        pulses = groups["Etc/UTC"]
        self.assertEqual(
            [t.strftime("%H:%M") for t in pulses],
            ["08:23", "12:23", "16:23", "20:23", "00:23", "04:23"],
        )
        # No evening-only blind interval if all the narrow native targets go missing.
        self.assertTrue(
            all(
                b - a == timedelta(hours=4)
                for a, b in zip(pulses, pulses[1:] + [pulses[0] + timedelta(days=1)])
            )
        )
        for pulse in pulses[3:]:
            require_due("2030-06-01", pulse)

    def test_actual_planner_clock_is_legible_even_when_a_timer_label_is_early_or_late(self):
        early = observation(datetime.fromisoformat("2026-12-04T09:41:28+00:00"))
        self.assertEqual(
            early,
            {"observed": "2026-12-04T15:11:28+05:30", "due": "2026-12-03", "preparing": "none"},
        )
        warm = observation(datetime.fromisoformat("2026-12-04T19:17:00+05:30"))
        self.assertEqual((warm["due"], warm["preparing"]), ("2026-12-03", "2026-12-04"))
        late = observation(datetime.fromisoformat("2026-12-05T00:23:00+05:30"))
        self.assertEqual((late["due"], late["preparing"]), ("2026-12-04", "none"))
        with self.assertRaises(ValueError):
            observation(datetime(2026, 12, 4, 20))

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
