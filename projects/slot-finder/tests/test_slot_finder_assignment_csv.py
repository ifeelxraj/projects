from io import StringIO
import csv,json,unittest
from slotfind.slot_finder_commands import main
from test_slot_finder_venue import BRIEF


class AllocationCSV(unittest.TestCase):
    def test_csv_has_unambiguous_eligible_names_and_an_unplaced_row(self):
        b=json.loads(json.dumps(BRIEF));b['rooms'][1]['name']='Booth, "B"';out=StringIO(newline='')
        rc=main(['allocate','10:00-10:15','--brief','-','--format','csv','--require-all'],stdin=StringIO(json.dumps(b)),stdout=out)
        self.assertEqual(rc,3);rows=list(csv.DictReader(StringIO(out.getvalue(),newline='')))
        self.assertEqual(len(rows),2);self.assertEqual(json.loads(rows[0]['eligible_json']),['Booth, "B"']);self.assertEqual(rows[1]['status'],'unplaced');self.assertEqual(rows[1]['room'],'')
