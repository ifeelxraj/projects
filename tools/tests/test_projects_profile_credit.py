import unittest

from tools.projects_profile_credit import day_value, report, compare_increase


class ProfileCreditTest(unittest.TestCase):
    day = '2030-01-02'

    def fixture(self, commits=18):
        return {'data': {'user': {'login': 'sample', 'contributionsCollection': {
            'totalCommitContributions': commits, 'totalPullRequestContributions': 2,
            'contributionCalendar': {'weeks': [{'contributionDays': [
                {'date': '2030-01-01', 'contributionCount': 1},
                {'date': self.day, 'contributionCount': 21}]}]},
            'commitContributionsByRepository': [{'repository': {'nameWithOwner': 'sample/visible'},
                'contributions': {'nodes': [{'commitCount': 7}]}}]}}}}

    def test_uses_personal_commit_total_not_square_or_visible_breakdown(self):
        r = report(self.fixture(), self.day, 25)
        self.assertEqual((r['commit_contributions'], r['calendar_contributions'],
                          r['pull_request_contributions'], r['remaining']), (18, 21, 2, 7))
        self.assertEqual(r['visible_repository_breakdown'][0]['commit_contributions'], 7)
        self.assertEqual(report(self.fixture(30), self.day, 25)['remaining'], 0)
        self.assertNotIn('goal', report(self.fixture(0), self.day))

    def test_missing_profile_calendar_or_numbers_are_not_zero_credit(self):
        for payload in ({'errors': ['no data']}, {'data': {'user': None}}, self.fixture(None), self.fixture(-1)):
            with self.assertRaises(ValueError):
                report(payload, self.day)
        with self.assertRaises(ValueError):
            report(self.fixture(), '2030-01-03')
        for bad in ('20300102', '2030-02-30', 'now'):
            with self.assertRaises(ValueError):
                day_value(bad)

    def test_measures_more_not_absolute_total_or_other_calendar_activity(self):
        current = dict(report(self.fixture(1779), self.day), observed_at='2030-01-03T03:00:00Z')
        before = dict(current, login='SAMPLE', commit_contributions=1766,
                      calendar_contributions=99999, observed_at='2030-01-02T12:00:00Z')
        r = compare_increase(current, before, 25000)
        self.assertEqual((r['measured_increase'], r['increase_remaining']), (13, 24987))
        self.assertEqual(compare_increase(current, before, 10)['increase_remaining'], 0)
        lower = compare_increase(dict(current, commit_contributions=1764), before, 25000)
        self.assertEqual((lower['measured_increase'], lower['increase_remaining']), (-2, 25002))
        for bad in (dict(before, login='other'), dict(before, day='2030-01-01'),
                    dict(before, observed_at='2031-01-01T00:00:00Z'), dict(before, commit_contributions=True)):
            with self.assertRaises(ValueError):
                compare_increase(current, bad, 25000)
        self.assertNotIn('measured_increase', current)
