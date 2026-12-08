"""A small, reproducible data packet for one fictional sitting; no executable content."""

import csv
from hashlib import sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo
from .slot_finder_assignment_export import data, files
from .slot_finder_assignment_receipt import receipt
from .slot_finder_assignment_sheet import sheet


def parts(ctx):
    content = files(ctx)
    manifest = json.loads(content['manifest.json'])
    out = StringIO(newline='')
    writer = csv.writer(out)
    writer.writerow(['session', 'status', 'room', 'eligible_json'])
    for a in manifest['allocation']['assignments']:
        writer.writerow([a['session'], 'unplaced' if a['room'] is None else 'placed', a['room'],
                         json.dumps(a['eligible'], ensure_ascii=False, separators=(',', ':'))])
    content.update({
        'seating.html': sheet(ctx).encode('utf-8'),
        'roster.csv': out.getvalue().encode('utf-8'),
        'receipt.json': data(receipt(ctx)),
        'README.txt': (f"{ctx.case['id']} / simultaneous room assignment\n\n"
                       "Open seating.html offline for the whole plan. roster.csv includes sessions that did not fit.\n"
                       "brief.json is the fictional input; manifest.json records arguments, JSON result and status.\n"
                       "In Slot Finder use the assignment lab's verify command on receipt.json to reproduce it.\n"
                       "SHA256SUMS detects byte changes, not identity. No command needs to be taken from a packet.\n"
                       "A plan is not a reservation.\n").encode('utf-8'),
    })
    content['SHA256SUMS'] = ''.join(f'{sha256(content[n]).hexdigest()}  {n}\n' for n in sorted(content)).encode('ascii')
    return content


def archive(content):
    buf = BytesIO()
    with ZipFile(buf, 'w', compression=ZIP_STORED) as z:
        for name in sorted(content):
            entry = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, content[name])
    return buf.getvalue()


def packet(ctx, args):
    content = parts(ctx)
    raw = archive(content)
    target = Path(args.file)
    with target.open('xb') as f:
        f.write(raw)
    return {'id': ctx.case['id'], 'archive': str(target), 'files': sorted(content), 'sha256': sha256(raw).hexdigest()}
