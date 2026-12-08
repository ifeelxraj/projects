import json
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from csvclean.csv_cleaner_commands import main


class EvidenceFilter(unittest.TestCase):
    def test_filter_is_before_limit_and_never_changes_global_counts(self):
        a='id,v\nA,1\nB,2\nC,3\nD,4\n';b='id,v\nB,8\nC,9\nE,1\n'
        with TemporaryDirectory() as tmp:
            p=Path(tmp)/'b.csv';p.write_text(b)
            def run(*flags):
                out=StringIO();s=main(['compare','-',str(p),'--key','id',*flags],stdin=StringIO(a),stdout=out,stderr=StringIO())
                return s,out.getvalue()
            rc,out=run('--details','1','--kind','one-for-one');r=json.loads(out);self.assertEqual(rc,0)
            self.assertEqual(r['differences'][0]['key'],['B']);self.assertEqual(r['omitted_keys'],1)
            self.assertEqual(r['excluded_keys'],3);self.assertEqual(r['summary'],json.loads(run()[1])['summary'])
            self.assertEqual(run('--kind','new-key'),(2,''))
