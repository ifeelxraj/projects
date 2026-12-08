from copy import deepcopy
import unittest
from slotfind.slot_finder_time_ranges import span
from slotfind.slot_finder_venue import parse, report

BRIEF={'windows':['09:00-12:00'],'rooms':[
    {'name':'A','seats':20,'amenities':['screen'],'bookings':[{'when':'10:00-10:20','status':'tentative'}]},
    {'name':'B','seats':10,'amenities':[],'bookings':[]}],
    'sessions':[{'name':'Open','people':8,'needs':[]},{'name':'Slides','people':12,'needs':['screen']}]}


class VenueRules(unittest.TestCase):
    def test_whole_interval_before_and_after(self):
        v=parse(BRIEF);w=span('09:40-10:00');self.assertEqual([a['room'] for a in report(v,w,'strict')['assignments']],['B','A'])
        self.assertFalse(report(v,w,'setup')['complete']);self.assertFalse(report(v,span('10:20-10:30'),'reset')['complete'])
        self.assertTrue(report(v,span('10:00-10:20'),'confirmed')['complete']);self.assertFalse(report(v,span('08:55-09:05'),'confirmed')['complete'])
    def test_closed_rooms_and_shortage_names(self):
        b=deepcopy(BRIEF);b['rooms']=[];r=report(parse(b),span('09:00-09:05'),'strict');self.assertEqual(r['shortage'],{'sessions':['Open','Slides'],'rooms':[],'missing':2})
        b=deepcopy(BRIEF);b['rooms'][0]['seats']=True
        with self.assertRaises(ValueError):parse(b)
