import unittest
from slotfind.slot_finder_assignment_greedy import first_fit,improvement


class AlternatingExplanation(unittest.TestCase):
    def test_two_step_repair_and_no_false_move_at_optimum(self):
        e=((0,1),(0,),(2,));c=first_fit(e);self.assertEqual(c,[0,None,2]);self.assertEqual(improvement(e,c),[(1,0),(0,1)])
        self.assertEqual(improvement(((0,),(0,)),[0,None]),[])
    def test_longer_chain(self):
        e=((0,1),(1,2),(0,));self.assertEqual(improvement(e,first_fit(e)),[(2,0),(0,1),(1,2)])
