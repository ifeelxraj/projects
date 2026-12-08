from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from csvclean.csv_cleaner_compare_receipt import LIMIT,load_receipt,receipt,verify
from csvclean.csv_cleaner_reconcile_cases import Pair
from test_csv_cleaner_reconcile_cases import SAMPLE


class ComparisonReceipts(unittest.TestCase):
    def test_strictly_reproduce_not_just_truthy_equal(self):
        p=Pair(SAMPLE,'unchanged','snapshot');r,e=p.run('ledger','literal');c=dict(id='C00-0005',inputs={'policy':'literal'},expected=e)
        def replay(_,ident):
            self.assertEqual(ident,c['id']);return c,p,r
        original=receipt(c,p,r);self.assertTrue(verify(original,{},replay)['reproduced'])
        for field,value in [('equal',1),('matched_rows',999)]:
            altered=deepcopy(original);altered['summary'][field]=value
            with self.assertRaises(ValueError):verify(altered,{},replay)
        with self.assertRaises(ValueError):verify(dict(original,path='not read'),{},replay)

    def test_size_and_duplicate_keys_rejected(self):
        with TemporaryDirectory() as tmp:
            p=Path(tmp)/'receipt.json'
            for data in [b' '* (LIMIT+1),b'{"a":1,"a":2}',b'\xff']:
                p.write_bytes(data)
                with self.assertRaises(ValueError):load_receipt(p)
