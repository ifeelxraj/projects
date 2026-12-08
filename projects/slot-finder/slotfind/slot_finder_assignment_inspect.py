"""Compare the entire packet with one generated for the expected case, without extracting it."""

from hashlib import sha256
from io import BytesIO
from pathlib import Path
from stat import S_ISREG
from zipfile import BadZipFile, ZIP_STORED, ZipFile
from .slot_finder_assignment_packet import parts

LIMIT = 512 * 1024


def inspect(ctx, args):
    expected = parts(ctx)
    path = Path(args.file)
    if not S_ISREG(path.stat().st_mode):
        raise ValueError('choose a regular allocation packet')
    with path.open('rb') as f:
        raw = f.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError('allocation packet exceeds 512 KiB')
    try:
        with ZipFile(BytesIO(raw)) as z:
            if sorted(z.namelist()) != sorted(expected):
                raise ValueError('packet must contain exactly the seven expected names, once each')
            for entry in z.infolist():
                want = expected[entry.filename]
                if (entry.compress_type != ZIP_STORED or entry.file_size != len(want)
                        or entry.compress_size != len(want) or entry.flag_bits & 1
                        or not S_ISREG(entry.external_attr >> 16)):
                    raise ValueError('not a plain stored allocation file: ' + entry.filename)
                if z.read(entry) != want:
                    raise ValueError('contents differ for ' + entry.filename)
    except (BadZipFile, RuntimeError, NotImplementedError) as exc:
        raise ValueError('invalid allocation packet') from exc
    return {'id': ctx.case['id'], 'reproduced_files': sorted(expected), 'sha256': sha256(raw).hexdigest()}
