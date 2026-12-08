from io import StringIO
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from csvclean.csv_cleaner_commands import main


class PublishComparison(unittest.TestCase):
    def test_publish_valid_difference_but_never_clobber_after_bad_data(self):
        with TemporaryDirectory() as tmp:
            a,b,out=[Path(tmp)/n for n in ('a.csv','b.csv','report.json')]
            a.write_text('id,v\nA,1\n');b.write_text('id,v\nA,2\n')
            def run(*extra):
                return main(['compare',str(a),str(b),'--key','id','-o',str(out),'--fail-on-change',*extra],stderr=StringIO())
            self.assertEqual(run(),3);original=out.read_bytes();self.assertEqual(json.loads(original)['summary']['matched_rows'],0)
            self.assertEqual(run(),2);b.write_text('id,v\nA,2\ninvalid\n');self.assertEqual(run('--replace'),1)
            self.assertEqual(out.read_bytes(),original)
            b.write_text('id,v\nA,1\n');self.assertEqual(run('--replace'),0)
            out.unlink();os.link(b,out);self.assertEqual(run('--replace'),2);self.assertEqual(b.read_text(),'id,v\nA,1\n')
