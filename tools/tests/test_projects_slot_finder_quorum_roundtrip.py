"""The quoted-room clinic must survive both public CSV tools, not just in-memory replay."""
import json
from pathlib import Path
import shlex
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
DESK = ROOT/'projects'/'slot-finder'
CLEANER = ROOT/'projects'/'csv-cleaner'/'csv-cleaner'


def lab(verb, ident):
    return subprocess.run([sys.executable, '-m', 'slotfind.slot_finder_quorum_lab', verb, ident],
                          cwd=DESK, capture_output=True, check=True).stdout


class Interchange(unittest.TestCase):
    def test_quoted_unicode_rooms_follow_the_same_start_through_both_real_launchers(self):
        for ident in ('Q11-0001', 'Q11-0414', 'Q11-0832'):
            with self.subTest(ident=ident):
                raw = lab('calendar',ident)
                self.assertIn('कमरा'.encode(),raw)
                checked = subprocess.run([sys.executable, str(CLEANER), 'clean', '-', '--require', 'resource'],
                                         input=raw, capture_output=True, check=True).stdout
                expected = json.loads(lab('show',ident))
                launcher, *args = shlex.split(expected['cli'])
                self.assertEqual(launcher, './slot-finder')
                # Use the local known executable; shlex only recovers its arguments, never invoke a shell.
                output = subprocess.run([sys.executable, str(DESK/'slot-finder'), *args], input=checked,
                                        capture_output=True, check=True).stdout
                self.assertEqual([{k: opt[k] for k in ('start','end','rooms')} for opt in json.loads(output)],
                                 expected['choices'])
