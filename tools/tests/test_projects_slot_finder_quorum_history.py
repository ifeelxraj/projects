import unittest

from tools.projects_slot_finder_quorum_history import added, contract


class QuorumHistory(unittest.TestCase):
    title = 'test(slot-finder): Q01-0065 handover, shift -8m, 10m, strict, quorum 1'
    path = 'projects/slot-finder/examples/quorum/q01-handover/slot_finder_quorum_002.jsonl'

    def test_data_title_and_actual_change_are_both_required(self):
        files = [['1','0',self.path]]
        self.assertEqual(contract(self.title, files), ('Q01',65,self.path))
        self.assertIsNone(contract('docs(slot-finder): explain a replay', [['2','0','README.md']]))
        for title, change in [(self.title, files+[['1','0','extra']]), (self.title.replace('0065','0064'), files),
                              ('docs: label only',files), (self.title,[['2','1',self.path]])]:
            with self.assertRaises(ValueError):
                contract(title, change)

    def test_refuses_reordered_hunk_wrong_id_and_missing_witness(self):
        case = contract(self.title, [['1','0',self.path]])
        raw = ('+{"id":"Q01-0065","inputs":{"chapter":"Q01","delay":-8,"duration":10,"policy":"strict","required":1},'
               '"expected":{"starts":0,"first":null,"relay_only":0,"first_relay":null,"starts_sha256":"'+'0'*64+'"}}')
        patch = ['+++ b/'+self.path,'@@ -0,0 +1 @@',raw]
        self.assertEqual(added(patch, case)[0],raw[1:]+'\n')
        for change in ([patch[0],'@@ -1,0 +2 @@',raw],patch+[raw],patch[:2]+[raw.replace('0065','0066')],
                       patch[:2]+[raw.replace('starts_sha256','unknown')]):
            with self.assertRaises(ValueError):
                added(change, case)
