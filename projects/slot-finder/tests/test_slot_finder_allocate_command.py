from io import StringIO
import json
import unittest
from slotfind.slot_finder_commands import main
from test_slot_finder_venue import BRIEF


class PublicAllocation(unittest.TestCase):
    def test_partial_is_success_unless_required(self):
        for extra,status in [([],0),(['--require-all'],3)]:
            out=StringIO();rc=main(['allocate','10:00-10:15','--brief','-',*extra],stdin=StringIO(json.dumps(BRIEF)),stdout=out)
            self.assertEqual(rc,status);self.assertEqual(json.loads(out.getvalue())['shortage']['missing'],1)
    def test_invalid_brief_does_not_emit_a_result(self):
        for bad in ('{}','{"rooms":[],"rooms":[]}',json.dumps(dict(BRIEF,rooms=[False]))):
            out=StringIO();self.assertEqual(main(['allocate','10:00-11:00','--brief','-'],stdin=StringIO(bad),stdout=out,stderr=StringIO()),1);self.assertFalse(out.getvalue())
