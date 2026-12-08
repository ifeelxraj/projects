import unittest
from slotfind.slot_finder_assignment_relations import restrict


class StricterQueries(unittest.TestCase):
    def test_capacity_does_not_excuse_a_new_edge(self):
        loose={'eligible':[[0,1],[0]],'seated':2}
        self.assertEqual(restrict(loose,dict(eligible=[[0],[0]],seated=1)),1)
        with self.assertRaises(ValueError):restrict(loose,dict(eligible=[[0,2],[0]],seated=2))
        with self.assertRaises(ValueError):restrict(loose,dict(eligible=[[0,1],[0]],seated=3))
