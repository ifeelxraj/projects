import unittest
from csvclean.csv_cleaner_reconcile_cases import Pair, compact, coordinate, records, validate


SAMPLE=dict(code='C00',slug='test-ledger',title='Example',question='Which rows remain?',
            columns=['item','line','value','size','note'],alternative=['S','u'],revision=['z','red','large'],
            before=[['s','A','U','small','hot'],['s','B','V','small','cold'],
                    ['s','A','U','small','hot'],['t','B','V','mid','report, "ok"\nline 2']])


class OccurrenceOracle(unittest.TestCase):
    def test_real_duplicate_is_not_an_arbitrary_update(self):
        p=Pair(SAMPLE,'restate','snapshot');r,e=p.run('ledger','literal')
        self.assertEqual(r.summary['kinds']['unpaired'],1)
        self.assertEqual((e['matched'],e['before_only'],e['after_only']),(2,2,2))
        self.assertTrue(Pair(SAMPLE,'swap','snapshot').run('headline','literal')[0].summary['equal'])
        self.assertFalse(Pair(SAMPLE,'swap','snapshot').run('line','literal')[0].summary['equal'])

    def test_all_serialized_queries_pass_and_malformed_template_fails(self):
        rows=list(records(SAMPLE));self.assertEqual(len(rows),960)
        self.assertEqual(len({compact(r['inputs']) for r in rows}),960)
        self.assertEqual(rows[-1]['inputs'],coordinate(SAMPLE,960))
        p=Pair(SAMPLE,'unchanged','archive');p.after=p.before
        with self.assertRaises(ValueError):p.run('line','literal')
        with self.assertRaises(ValueError):validate(dict(SAMPLE,columns=['x']*5))
