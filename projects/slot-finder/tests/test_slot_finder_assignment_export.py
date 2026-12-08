from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from slotfind.slot_finder_assignment_cases import Workbook,chapters
from slotfind.slot_finder_assignment_export import export
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_commands import main


class ExactBriefExport(unittest.TestCase):
    def test_materialized_variant_runs_and_existing_directory_is_refused(self):
        b=Workbook(chapters()['A01']);_,_,brief,v,w=b.query(93);ctx=Context(b.record(93),b.chapter,brief,v,w)
        with TemporaryDirectory() as tmp:
            d=Path(tmp)/'new';a=SimpleNamespace(directory=d);export(ctx,a);m=json.loads((d/'manifest.json').read_bytes());args=m['arguments'];self.assertEqual(args[3],'brief.json');args[3]=str(d/'brief.json');out=StringIO();self.assertEqual(main(args,stdout=out),m['status']);self.assertEqual(json.loads(out.getvalue()),m['allocation'])
            with self.assertRaises(FileExistsError):export(ctx,a)
