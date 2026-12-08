import hashlib
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile
from csvclean.csv_cleaner_compare_packet import packet,publish_packet
from csvclean.csv_cleaner_reconcile_cases import Pair
from test_csv_cleaner_reconcile_cases import SAMPLE


class CasePacket(unittest.TestCase):
    def test_checksum_inventory_and_no_clobber(self):
        p=Pair(SAMPLE,'restate','overlap');r,e=p.run('line','trimmed');c=dict(id='C00-test',inputs=dict(
            chapter='C00',edit='restate',delivery='overlap',view='line',policy='trimmed'),expected=e)
        content=packet(c,p,r);self.assertEqual(content,packet(c,p,r))
        with ZipFile(BytesIO(content)) as z:
            self.assertIsNone(z.testzip());self.assertEqual(set(z.namelist()),set(('before.csv','after.csv','comparison.html',
                'manifest.json','receipt.json','READ-ME.txt','SHA256SUMS.txt')))
            self.assertEqual(z.read('after.csv').decode(),p.after);self.assertEqual(json.loads(z.read('receipt.json'))['evidence'],e)
            for line in z.read('SHA256SUMS.txt').decode().splitlines():
                sha,name=line.split('  ',1);self.assertEqual(hashlib.sha256(z.read(name)).hexdigest(),sha)
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/'case.zip';publish_packet(path,content)
            with self.assertRaises(FileExistsError):publish_packet(path,b'replacement')
            self.assertEqual(path.read_bytes(),content)
