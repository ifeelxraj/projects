import unittest
from csvclean.csv_cleaner_compare_trace import key_trace
from csvclean.csv_cleaner_reconcile_cases import Pair
from test_csv_cleaner_reconcile_cases import SAMPLE


class KeyProvenance(unittest.TestCase):
    def go(self,op,view,policy,key):
        p=Pair(SAMPLE,op,'snapshot');r,_=p.run(view,policy)
        return key_trace({'id':'fixture','inputs':{'view':view,'policy':policy}},p,r,key)

    def test_raw_spellings_are_not_lost_when_keys_fold(self):
        t=self.go('spell-key','ledger','fold-keys',['S'])
        self.assertEqual(t['group']['matched'],3)
        self.assertEqual([r['record'] for r in t['before_records']],[1,2,3])
        self.assertEqual([r['raw_key'] for r in t['after_records']],[['S'],['s'],['s']])
        self.assertIsNone(t['one_for_one_fields'])

    def test_one_for_one_deltas_but_no_fabricated_pairing_for_many(self):
        t=self.go('revise','line','literal',['s','A'])
        self.assertEqual(t['one_for_one_fields'],[dict(column='value',before='U',after='red')])
        self.assertIsNone(self.go('restate','ledger','literal',['s'])['one_for_one_fields'])
        with self.assertRaises(ValueError):self.go('unchanged','line','literal',['s'])
