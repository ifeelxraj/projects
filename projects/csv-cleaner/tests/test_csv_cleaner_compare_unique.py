from io import StringIO
import unittest
from csvclean.csv_cleaner_reader import Problem
from csvclean.csv_cleaner_reconcile import reconcile


class UniqueKeyContracts(unittest.TestCase):
    def test_uniqueness_is_after_key_normalization_and_diagnostics_do_not_echo_cells(self):
        left='id,v\n Straße ,a\nSTRASSE,b\n';right='id,v\nSTRASSE,b\n'
        def run(mode,strict):
            return reconcile(StringIO(left),StringIO(right),keys=['id'],key_mode=mode,require_unique=strict)
        self.assertFalse(run('exact',True).summary['equal'])
        with self.assertRaises(Problem) as captured:run('fold',True)
        self.assertEqual(captured.exception.first,3);self.assertIn('before:',str(captured.exception))
        self.assertNotIn('STRASSE',str(captured.exception));self.assertEqual(run('fold',False).summary['matched_rows'],1)

    def test_unchanged_copies_on_after_are_still_a_contract_violation(self):
        with self.assertRaisesRegex(Problem,'after: duplicate normalized key'):
            reconcile(StringIO('id\na\n'),StringIO('id\na\na\n'),keys=['id'],require_unique=True)
