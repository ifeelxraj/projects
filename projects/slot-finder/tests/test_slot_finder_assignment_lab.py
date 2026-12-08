from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from slotfind.slot_finder_assignment_cases import chapters,Workbook,compact
from slotfind.slot_finder_assignment_lab import check,replay,shard


class StoredAllocation(unittest.TestCase):
    def test_detects_wrong_case_bytes_and_invalid_id(self):
        ch=chapters()['A01'];rows=list(Workbook(ch).records())
        with TemporaryDirectory() as tmp:
            p=Path(tmp);books={'A01':(p,ch)}
            for j in range(14):(p/shard(j+1)).write_text(''.join(compact(r)+'\n' for r in rows[70*j:70*(j+1)]))
            self.assertEqual(check(p,ch)['cases'],980);self.assertEqual(replay(books,'A01-0081')[0],rows[80])
            (p/shard(1)).write_text('{}\n');
            with self.assertRaises(ValueError):check(p,ch)
            with self.assertRaises(ValueError):replay(books,'A01-0001')
            with self.assertRaises(ValueError):replay(books,'A01-0000')
