from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from slotfind.slot_finder_assignment_lab import SHELF,published,replay
from slotfind.slot_finder_assignment_views import Context
from slotfind.slot_finder_assignment_packet import archive,parts
from slotfind.slot_finder_assignment_inspect import inspect,LIMIT


class ReproducePacket(unittest.TestCase):
    def test_verify_by_known_case_not_an_argument_or_path_in_the_zip(self):
        ctx=Context(*replay(published(SHELF),'A01-0081'));content=parts(ctx)
        with TemporaryDirectory() as tmp:
            a=SimpleNamespace(file=Path(tmp)/'in.zip');a.file.write_bytes(archive(content));self.assertEqual(len(inspect(ctx,a)['reproduced_files']),7)
            for raw in (archive(dict(content,**{'manifest.json':b'{}'})),archive(dict(content,extra=b'not a member')),b'?',b'x'*(LIMIT+1)):
                a.file.write_bytes(raw)
                with self.assertRaises(ValueError):inspect(ctx,a)
