import unittest
from slotfind.slot_finder_assignment_cases import chapters,Workbook


class VenueScenarios(unittest.TestCase):
    def test_scene_identity_is_not_a_label(self):
        books=chapters();self.assertEqual(len(books),51);w=Workbook(books['A01']);rows=list(w.records())
        self.assertEqual(len({r['inputs']['problem_sha256'] for r in rows}),980)
        self.assertEqual(rows[0]['expected']['chosen'],[1,0,2]);self.assertEqual(rows[-1]['id'],'A01-0980')
        identities={}
        for code,ch in books.items():
            for demand,(_,_,value) in Workbook(ch).scenes.items():
                group=(ch.card['slug'],demand);self.assertEqual(identities.setdefault(value,group),group)
        self.assertEqual(len(identities),17*5)
