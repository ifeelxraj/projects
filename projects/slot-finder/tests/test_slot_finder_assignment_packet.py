from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from zipfile import ZipFile
from slotfind.slot_finder_assignment_lab import SHELF,published,replay
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_packet import archive,parts,packet


class PortableAllocation(unittest.TestCase):
    def test_reproducible_checksums_and_no_overwrite(self):
        ctx=Context(*replay(published(SHELF),'A01-0081'));content=parts(ctx);raw=archive(content)
        self.assertEqual(raw,archive(dict(reversed(list(content.items())))))
        with ZipFile(BytesIO(raw)) as z:
            self.assertEqual(z.namelist(),sorted(content));self.assertEqual(z.read('seating.html'),content['seating.html'])
            for row in z.read('SHA256SUMS').decode().splitlines():
                h,n=row.split('  ');self.assertEqual(h,sha256(z.read(n)).hexdigest())
        with TemporaryDirectory() as tmp:
            a=SimpleNamespace(file=Path(tmp)/'sample.zip');packet(ctx,a);self.assertEqual(a.file.read_bytes(),raw)
            with self.assertRaises(FileExistsError):packet(ctx,a)
