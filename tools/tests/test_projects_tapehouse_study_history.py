import unittest
from tools.projects_tapehouse_study_history import case_change, record_patch


class HistoryContract(unittest.TestCase):
    def setUp(self):
        self.path = 'projects/finance/studies/payoff/finance_payoff_002.jsonl'
        self.title = 'test(finance): D-0041 fictional repayment'
        self.files = [['1', '0', self.path]]
        self.raw = '+{"id":"D-0041","inputs":{"windfall":100,"month":3},"expected":{"months":17}}'
        self.patch = ['+++ b/'+self.path, '@@ -0,0 +1 @@', self.raw]

    def test_only_one_actual_addition_in_the_right_shard_counts(self):
        c = case_change(self.title, self.files)
        self.assertEqual(c, ('D', 41, self.path))
        self.assertEqual(record_patch(self.patch, c), (self.raw[1:]+'\n', '{"month":3,"windfall":100}'))
        self.assertIsNone(case_change('feat(labs): show a result', [['3', '0', 'page.mjs']]))
        for title, files in [(self.title, [['1', '0', 'README.md']]), (self.title, self.files+[['1','0','doc']]),
                             ('test(finance): D-0040 another shard', self.files), (self.title, [['2','1',self.path]])]:
            with self.assertRaises(ValueError):
                case_change(title, files)

    def test_actual_record_matters_not_only_the_title(self):
        c = case_change(self.title, self.files)
        for bad in [self.patch+[self.raw], self.patch[:2]+[self.raw.replace('D-0041','D-0042')],
                    [self.patch[0], '@@ -1,0 +2 @@', self.raw], ['+++ b/notes', *self.patch[1:]],
                    self.patch[:2]+['+{"id":"D-0041","inputs":{},"expected":{}}']]:
            with self.assertRaises(ValueError):
                record_patch(bad, c)
