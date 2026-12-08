import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from csvclean.csv_cleaner_compare_lab import SPEC,catalog,check,replay,shard
from csvclean.csv_cleaner_reconcile_cases import records,compact
from test_csv_cleaner_reconcile_cases import SAMPLE


class WorkbookContract(unittest.TestCase):
    def test_numbered_records_and_expected_witness_must_actually_reproduce(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp); folder=root/'c00-test-ledger';folder.mkdir()
            (folder/SPEC).write_text(json.dumps(SAMPLE),encoding='utf-8')
            lines=[compact(c)+'\n' for c in records(SAMPLE)]
            for n in range(15):
                (folder/shard(n+1)).write_bytes(''.join(lines[n*64:n*64+64]).encode())
            self.assertEqual(check(folder,SAMPLE)['cases'],960);books=catalog(root)
            for n in (1,64,65,960):
                ident=f'C00-{n:04}';c,_,r=replay(books,ident);self.assertEqual(c['expected']['matched'],r.summary['matched_rows'])
            for ident in ('C00-0000','C00-0961','../C00-0001'):
                with self.assertRaises(ValueError):replay(books,ident)
            f=folder/shard(1);f.write_bytes(f.read_bytes().replace(b'"matched":4',b'"matched":8',1))
            with self.assertRaises(ValueError):replay(books,'C00-0001')
            with self.assertRaises(ValueError):check(folder,SAMPLE)
