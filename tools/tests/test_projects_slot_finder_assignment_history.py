import unittest
from tools.projects_slot_finder_assignment_history import added,compact,contract


class HistoricalAllocations(unittest.TestCase):
    title='test(slot-allocation): A01-0071 media-workshop-opening, minute 540 for 20, standby / setup'
    path='projects/slot-finder/examples/allocation/a01-media-workshop-opening/slot_finder_assignment_002.jsonl'
    def test_subject_needs_a_matching_data_append(self):
        stats=[['1','0',self.path]];self.assertEqual(contract(self.title,stats),('A01',71,self.path))
        for t,s in [(self.title.replace('0071','0070'),stats),('docs: claim an assignment',stats),(self.title,[['1','1',self.path]])]:
            with self.assertRaises(ValueError):contract(t,s)
    def test_shard_boundary_room_collision_and_false_witness(self):
        case=('A01',71,self.path);c={'id':'A01-0071','inputs':dict(chapter='A01',start=540,duration=20,demand='standby',policy='setup',problem_sha256='a'*64),
            'expected':dict(eligible=[[0],[0],[1]],chosen=[0,None,1],seated=2,short_sessions=[0,1],short_rooms=[0])}
        patch=['+++ b/'+self.path,'@@ -0,0 +1 @@','+'+compact(c)];self.assertEqual(added(patch,case)[1],'a'*64)
        for changed in (patch[:1]+['@@ -1,0 +2 @@',patch[2]],patch[:2]+[patch[2].replace('[0,null,1]','[0,0,1]')],patch[:2]+[patch[2].replace('"short_rooms":[0]','"short_rooms":[]')]):
            with self.assertRaises(ValueError):added(changed,case)
