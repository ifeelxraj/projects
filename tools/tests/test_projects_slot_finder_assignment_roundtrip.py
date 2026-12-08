import unittest
from tools.projects_slot_finder_assignment_roundtrip import check,samples


class PublicSeating(unittest.TestCase):
    def test_samples_cover_every_shard_and_policy(self):
        ids=list(samples('A23'));self.assertEqual(len(set(ids)),196);n=[int(i[-4:])-1 for i in ids];self.assertEqual({i//70 for i in n},set(range(14)));self.assertEqual({i%4 for i in n},set(range(4)))
    def test_csv_requires_missing_rows_as_well_as_exit_status(self):
        w={'complete':False,'assignments':[dict(session='Film',room=None,eligible=[])]};txt='session,status,room,eligible_json\nFilm,unplaced,,[]\n';check(w,3,txt,'csv')
        for rc,text in [(0,txt),(3,txt.splitlines(True)[0]),(3,txt.replace('unplaced','placed'))]:
            with self.assertRaises(ValueError):check(w,rc,text,'csv')
