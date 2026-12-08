from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from tools.projects_csv_cleaner_roundtrip import SHELF, catalog, run, samples


class ReplayedExports(unittest.TestCase):
    def test_sampler_covers_every_edit_and_layout_in_each_chapter(self):
        for code in ('C01', 'C09', 'C26'):
            ns = [int(ident[-4:])-1 for ident in samples(code)]
            self.assertEqual(len(set(ns)), 60)
            self.assertEqual({n//16 for n in ns}, set(range(60)))
            self.assertEqual({n//4 % 4 for n in ns}, set(range(4)))
            self.assertEqual({n % 4 for n in ns}, set(range(4)))

    def test_actual_receiving_slip_roundtrip_and_offline_files(self):
        with TemporaryDirectory() as temp:
            dest = Path(temp)
            self.assertEqual(run(catalog(SHELF), ['C01'], dest), [
                {'chapter': 'C01', 'export_replays': 60, 'worked_packet': 'C01-0709'}])
            self.assertTrue((dest / 'C01-0709/comparison.html').is_file())
            self.assertTrue((dest / 'C01-0709.zip').is_file())
