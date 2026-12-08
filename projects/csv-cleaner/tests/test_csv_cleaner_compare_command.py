from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from csvclean.csv_cleaner_commands import main


class CompareCLI(unittest.TestCase):
    def run_case(self, left, right, *args):
        with TemporaryDirectory() as tmp:
            p = Path(tmp)/'after.tsv'; p.write_bytes(right.encode('utf-8-sig'))
            out, err = StringIO(), StringIO()
            rc = main(['compare','-',str(p),'--key','id','--after-delimiter','tab',*args],
                      stdin=StringIO(left,newline=''),stdout=out,stderr=err)
            return rc,out.getvalue(),err.getvalue()

    def test_named_columns_mixed_dialects_and_private_default(self):
        a = 'id,v\r\nSECRET,"one,\r\ntwo"\r\n'
        b = 'v\tid\r\n"one,\r\ntwo"\tSECRET\r\n'
        rc,out,err = self.run_case(a,b,'--fail-on-change')
        self.assertEqual((rc,err),(0,'')); self.assertTrue(json.loads(out)['summary']['equal'])
        self.assertNotIn('SECRET',out)
        rc,out,err = self.run_case(a,b.replace('one','ONE'),'--fail-on-change','--details','1')
        self.assertEqual(rc,3);self.assertEqual(json.loads(out)['differences'][0]['kind'],'one-for-one')

    def test_invalid_after_produces_no_partial_comparison(self):
        rc,out,err=self.run_case('id,v\nA,1\n','id\tv\nA\t1\n","oops\n')
        self.assertEqual((rc,out),(1,''));self.assertIn('after:',err)
