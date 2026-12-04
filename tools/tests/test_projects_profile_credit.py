import unittest

from tools.projects_profile_credit import day_value, report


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
