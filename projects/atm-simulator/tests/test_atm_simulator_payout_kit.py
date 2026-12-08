import hashlib
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile
from payout.atm_simulator_payout_cases import record
from payout.atm_simulator_payout_kit import kit,publish
from test_atm_simulator_payout_cases import SAMPLE


class OfflineKit(unittest.TestCase):
    def test_known_members_and_no_overwrite(self):
        c=record(SAMPLE,1);data=kit(c,SAMPLE);self.assertEqual(data,kit(c,SAMPLE))
        with ZipFile(BytesIO(data)) as z:
            self.assertIsNone(z.testzip());self.assertEqual(set(z.namelist()),{'payout.html','case.json','policies.json','neighbors.json','receipt.json','READ-ME.txt','SHA256SUMS.txt'})
            self.assertEqual(json.loads(z.read('case.json')),c);self.assertEqual(json.loads(z.read('receipt.json'))['evidence'],c['expected'])
            for line in z.read('SHA256SUMS.txt').decode().splitlines():
                sha,name=line.split('  ',1);self.assertEqual(hashlib.sha256(z.read(name)).hexdigest(),sha)
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/'drawer.zip';publish(path,data)
            with self.assertRaises(FileExistsError):publish(path,b'other')
            self.assertEqual(path.read_bytes(),data);self.assertEqual(list(Path(tmp).iterdir()),[path])
