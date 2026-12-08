from io import StringIO
import unittest

from csvclean.csv_cleaner_columns import OptionError
from csvclean.csv_cleaner_reader import Problem
from csvclean.csv_cleaner_reconcile import reconcile


def compare(a, b, **kw):
    return reconcile(StringIO(a, newline=''), StringIO(b, newline=''), **kw)


class Reconciliation(unittest.TestCase):
    def test_cancel_copies_and_keep_residuals_not_cartesian_pairs(self):
        r = compare('id,v\na,7\na,7\na,8\nb,1\n', 'v,id\n7,a\n9,a\n9,a\n2,c\n', keys=['id'])
        self.assertEqual(r.summary['matched_rows'], 1)
        self.assertEqual((r.summary['before_only'], r.summary['after_only']), (3, 3))
        self.assertEqual(r.groups[0], {'key':['a'],'kind':'unpaired','matched':1,
                         'before':[{'values':['7'],'copies':1},{'values':['8'],'copies':1}],
                         'after':[{'values':['9'],'copies':2}]})
        self.assertEqual([g['kind'] for g in r.groups[1:]], ['gone-key','new-key'])
        self.assertNotIn('differences', r.report())
        self.assertEqual(r.report(1)['omitted_keys'], 2)

    def test_composite_keys_are_tuples_and_normalization_is_opt_in(self):
        s = 'town,bin,v\n Straße ,01,Cafe\u0301\na|b,c,1\n'
        t = 'bin,v,town\n01,Café,STRASSE\nb|c,1,a\n'
        for modes, count in [(('exact','exact'),0), (('fold','exact'),0), (('fold','fold'),1)]:
            r = compare(s,t,keys=('town','bin'),key_mode=modes[0],value_mode=modes[1])
            self.assertEqual(r.summary['matched_rows'],count)
        self.assertFalse(compare('id\n01\n','id\n1\n',keys=['id']).summary['equal'])
        self.assertEqual(compare('id\na\na\n','id\na\n',keys=['id']).groups[0]['kind'],'extra-before')

    def test_late_malformed_rows_and_explicit_views(self):
        with self.assertRaisesRegex(Problem,'after: blank component'):
            compare('id,v\nA,1\n','id,v\nA,1\n ,2\n',keys=['id'])
        with self.assertRaisesRegex(OptionError,'header sets differ'):
            compare('id,v,t\n','v,id\n',keys=['id'])
        r=compare('id,v,t\nA,1,left\n','v,id\n1,A\n',keys=['id'],values=['v'])
        self.assertTrue(r.summary['equal'])
        with self.assertRaisesRegex(Problem,'after: expected 3 fields'):
            compare('id,v\na,1\n','id,v,ignored\na,1\n',keys=['id'],values=['v'])
