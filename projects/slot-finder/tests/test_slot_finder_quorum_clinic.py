import io
from copy import deepcopy
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from slotfind.slot_finder_time_ranges import clock
from slotfind.slot_finder_commands import main as query
from slotfind.slot_finder_quorum_clinic import Day, compact, records, validate_spec
from slotfind.slot_finder_quorum_lab import SPEC, catalog, check_chapter, cli_args, locate, main, shard


class RoomClinic(unittest.TestCase):
    spec = dict(code='Q00', slug='test', title='Relay', question='Who stays?', pivot='Move the handover.',
                windows=[['09:00','10:00']], manual=[], step=5, anchor='09:00', durations=[10,20,30,60],
                bookings=[['A','09:00','09:30','busy',0,1], ['B','09:30','10:00','busy',1,0],
                          ['C','09:00','10:00','cancelled',0,0], ['D','09:00','10:00','tentative',0,0]])

    def test_false_headcount_has_a_timeline_not_just_a_boolean(self):
        day = Day(self.spec, 0, 'strict')
        scores, starts = day.evaluate(60, 2)
        self.assertEqual((starts,scores['relay_only'],scores['first_relay']), ([],1,540))
        trace = day.witness(540,60)
        self.assertEqual([r['rooms'] for r in trace], [['B','C'],['A','C']])
        self.assertEqual(trace[0]['until'], trace[1]['from'])

    def test_exact_bytes_coordinate_check_and_replay_through_real_calendar_parser(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp); folder = root/'q00-test'; folder.mkdir()
            (folder/SPEC).write_text(json.dumps(self.spec), encoding='utf-8')
            material = list(records(self.spec))
            self.assertEqual(len(material),832)
            for k in range(13):
                (folder/shard(k+1)).write_text(''.join(compact(c)+'\n' for c in material[64*k:64*k+64]),encoding='utf-8')
            self.assertEqual(check_chapter(folder,self.spec)['shards'],13)
            books = catalog(root)
            for ident in ('Q00-0001','Q00-0414','Q00-0832'):
                spec,c,day,starts = locate(books,ident)
                pipe,out = io.StringIO(),io.StringIO()
                self.assertEqual(main(['calendar',ident],root=root,out=pipe),0)
                pipe.seek(0)
                self.assertEqual(query(cli_args(spec,c,day),stdin=pipe,stdout=out),0)
                self.assertEqual([(r['start'], r['end'], tuple(r['rooms'])) for r in json.loads(out.getvalue())],
                                 [(clock(t), clock(t+c['inputs']['duration']), rooms) for t,rooms in starts])
            with self.assertRaises(ValueError):
                locate(books,'Q00-0833')
            p=folder/shard(1); p.write_bytes(p.read_bytes().replace(b'"required":1',b'"required":2',1))
            with self.assertRaises(ValueError):
                locate(books,'Q00-0001')
            with self.assertRaises(ValueError):
                check_chapter(folder,self.spec)

    def test_reject_a_shared_template_mistake_even_if_both_engines_would_agree(self):
        validate_spec(self.spec)
        for index, value in [(0, '  A'), (3, 'tentitive'), (4, True), (4, 2)]:
            s = deepcopy(self.spec)
            s['bookings'][0][index] = value
            with self.assertRaises(ValueError):
                validate_spec(s)
        s = deepcopy(self.spec)
        s['bookings'][0][2] = '09:02'  # When delay is -12 the end would precede the start.
        with self.assertRaises(ValueError):
            validate_spec(s)
