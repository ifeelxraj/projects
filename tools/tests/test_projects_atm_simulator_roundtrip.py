import unittest
from tools.projects_atm_simulator_roundtrip import audit,catalog,sample_ids,SHELF


class ActualPayoutCommands(unittest.TestCase):
    def test_sampler_and_launchable_receipt(self):
        codes=[int(v[-4:])-1 for v in sample_ids('P03')]
        self.assertEqual(len(set(codes)),117);self.assertEqual({n//8 for n in codes},set(range(117)))
        r=audit(catalog(SHELF),'P01');self.assertEqual(r['launcher_case'],'P01-0001');self.assertEqual(r['cli_replays'],117)
        self.assertTrue(0<r['valid_refusals']<117)
