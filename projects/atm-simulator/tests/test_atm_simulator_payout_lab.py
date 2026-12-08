from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from payout.atm_simulator_payout_lab import check,shard,replay
from payout.atm_simulator_payout_cases import compact,records
from test_atm_simulator_payout_cases import SAMPLE


class StoredQuotes(unittest.TestCase):
    def test_check_all_bytes_and_replay_only_published_ids(self):
        with TemporaryDirectory() as tmp:
            folder=Path(tmp); rows=list(records(SAMPLE));books={'P00':(folder,SAMPLE)}
            for j in range(13):
                (folder/shard(j+1)).write_text(''.join(compact(r)+'\n' for r in rows[j*72:(j+1)*72]))
            self.assertEqual(check(folder,SAMPLE)['cases'],936)
            self.assertEqual(replay(books,'P00-0936')[0],rows[-1]);(folder/shard(1)).write_text('{}\n')
            with self.assertRaises(ValueError):replay(books,'P00-0001')
            with self.assertRaises(ValueError):replay(books,'P00-0000')
            with self.assertRaises(ValueError):check(folder,SAMPLE)
