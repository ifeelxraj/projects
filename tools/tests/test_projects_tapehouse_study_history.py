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

    def test_liquidity_edition_checks_its_own_paths_and_partial_chapter(self):
        from tools.projects_tapehouse_study_history import LIQUIDITY, shard_lengths
        p = 'projects/finance/studies/calendar/finance_cash_calendar_032.jsonl'
        change = [['1', '0', p]]
        title = 'test(finance): C-1260 last actual calendar record'
        self.assertEqual(case_change(title, change, LIQUIDITY), ('C', 1260, p))
        self.assertEqual(shard_lengths(1260), [40]*31+[20])
        self.assertEqual(shard_lengths(1200), [40]*30)
        with self.assertRaises(ValueError):
            case_change(title.replace('1260', '1261'), change, LIQUIDITY)
        with self.assertRaises(ValueError):
            case_change(title, change)
        with self.assertRaises(ValueError):
            case_change(self.title, self.files, LIQUIDITY)

    def test_research_edition_has_four_short_final_shards_not_four_padded_ones(self):
        from tools.projects_tapehouse_study_history import EDITIONS, shard_lengths
        research = EDITIONS['research']
        self.assertEqual(set(research), set('GRXL'))
        for prefix, (slug, lab, stem, count) in research.items():
            with self.subTest(prefix=prefix):
                self.assertEqual(shard_lengths(count), [40]*62+[16])
                path = f'projects/{slug}/studies/{lab}/{stem}_063.jsonl'
                files = [['1', '0', path]]
                title = f'test({slug}): {prefix}-2496 final observation'
                contract = case_change(title, files, research)
                self.assertEqual(contract, (prefix, 2496, path))
                raw = '+{"id":"'+prefix+'-2496","inputs":{"n":1},"expected":{"n":2}}'
                self.assertEqual(record_patch(['+++ b/'+path, '@@ -15,0 +16 @@', raw], contract)[0], raw[1:]+'\n')
                with self.assertRaises(ValueError):
                    case_change(title.replace('2496', '2497'), files, research)
                for previous in ('scenario', 'liquidity'):
                    with self.assertRaises(ValueError):
                        case_change(title, files, EDITIONS[previous])
        with self.assertRaises(ValueError):
            case_change(self.title, self.files, research)
