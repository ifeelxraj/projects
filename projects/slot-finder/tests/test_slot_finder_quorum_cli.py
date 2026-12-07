import csv
import io
import json
import unittest

from slotfind.slot_finder_commands import main


class QuorumCLI(unittest.TestCase):
    def query(self, *args):
        source = 'resource,start,end,status\n"Desk, A",09:00,09:15,free\nB,09:15,09:30,busy\n'
        out = io.StringIO()
        rc = main(['quorum', '--calendar', '-', '--duration', '15', '--window', '09:00-09:30', *args],
                  stdin=io.StringIO(source), stdout=out, stderr=io.StringIO())
        return rc, out.getvalue()

    def test_csv_json_agree_on_names_that_contain_commas(self):
        args = ('--at-least', '2', '--limit', '1')
        rc, result = self.query(*args, '--format', 'json')
        self.assertEqual(rc, 0)
        self.assertEqual(json.loads(result), [{'start':'09:00', 'end':'09:15', 'minutes':15,
                                               'count':2, 'rooms':['B', 'Desk, A']}])
        rc, result = self.query(*args, '--format', 'csv')
        self.assertEqual(rc, 0)
        self.assertEqual(json.loads(next(csv.DictReader(io.StringIO(result)))['rooms_json']), ['B', 'Desk, A'])

    def test_no_matches_and_strict_requirement(self):
        self.assertEqual(self.query('--at-least', '3', '--format', 'json', '--require-match'), (3, '[]\n'))

    def test_limit_is_after_ranking_or_packing(self):
        args = ('--at-least', '1', '--format', 'json', '--step', '5', '--limit', '2')
        rc, ranked = self.query(*args, '--near', '09:10')
        self.assertEqual(rc, 0)
        self.assertEqual([r['start'] for r in json.loads(ranked)], ['09:10', '09:05'])
        rc, packed = self.query(*args, '--non-overlap')
        self.assertEqual(rc, 0)
        self.assertEqual([r['start'] for r in json.loads(packed)], ['09:00', '09:15'])
