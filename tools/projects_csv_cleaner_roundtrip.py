#!/usr/bin/env python3
"""Reproduce distributed comparison examples through the public CSV Cleaner commands."""

import argparse
import hashlib
from io import StringIO
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, BadZipFile

DESK = Path(__file__).resolve().parents[1] / 'projects' / 'csv-cleaner'
sys.path.insert(0, str(DESK))
from csvclean.csv_cleaner_commands import main as compare
from csvclean.csv_cleaner_compare_exports import NAMES, export_files
from csvclean.csv_cleaner_compare_lab import SHELF, catalog, replay

MEMBERS = {*NAMES, 'comparison.html', 'manifest.json', 'receipt.json', 'READ-ME.txt', 'SHA256SUMS.txt'}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def samples(code):
    """Cover all 15 edits × 4 physical layouts; rotate through all views and policies."""
    shift = int(code[1:]) - 1
    for edit in range(15):
        for layout in range(4):
            view, policy = (edit + layout) % 4, (edit + shift + 2 * layout) % 4
            yield f'{code}-{1 + 64 * edit + 16 * layout + 4 * view + policy:04}'


def check_csv(books, ident, directory):
    case, pair, expected = replay(books, ident)
    files = export_files(case, pair, expected)
    manifest = json.loads(files['manifest.json'])
    args = manifest['arguments'][:]
    require(args[:3] == ['compare', *NAMES], ident + ': wrong input arguments')
    for index, name in enumerate(NAMES, 1):
        require(hashlib.sha256(files[name]).hexdigest() == manifest['files'][name], ident + ': input checksum')
        path = directory / name
        path.write_bytes(files[name]); args[index] = str(path)
    out, errors = StringIO(), StringIO()
    status = compare([*args, '--details', '100', '--fail-on-change'], stdout=out, stderr=errors)
    require(status == (0 if expected.summary['equal'] else 3), ident + ': ' + errors.getvalue())
    report = json.loads(out.getvalue())
    differences = [g for g in expected.groups if g['kind'] != 'equal']
    require(report['summary'] == expected.summary and report['differences'] == differences
            and report['omitted_keys'] == 0, ident + ': different occurrence evidence')


def lab(*args):
    return json.loads(subprocess.check_output([sys.executable, '-m', 'csvclean.csv_cleaner_compare_lab', *args], cwd=DESK))


def check_packet(folder, code, destination):
    """Only open a packet just produced by this checkout, not an arbitrary user archive."""
    matches = re.findall(r'\*\*Worked case: `(' + re.escape(code) + r'-[0-9]{4})`\.\*\*',
                         (folder / 'README.md').read_text(encoding='utf-8'))
    require(len(matches) == 1, code + ': expected one published worked example')
    ident, = matches
    archive = destination / (ident + '.zip')
    require(lab('packet', ident, str(archive))['id'] == ident, ident + ': packet identity')
    extracted = destination / ident
    extracted.mkdir()
    with ZipFile(archive) as z:
        require(len(z.namelist()) == len(MEMBERS) and set(z.namelist()) == MEMBERS and z.testzip() is None,
                ident + ': unexpected or damaged archive members')
        for name in MEMBERS:
            (extracted / name).write_bytes(z.read(name))
    sums = (extracted / 'SHA256SUMS.txt').read_text(encoding='utf-8').splitlines()
    expected_sums = [hashlib.sha256((extracted / name).read_bytes()).hexdigest() + '  ' + name
                     for name in sorted(MEMBERS - {'SHA256SUMS.txt'})]
    require(sums == expected_sums, ident + ': packet inventory mismatch')
    verified = lab('verify', str(extracted / 'receipt.json'))
    require(verified.get('case') == ident and verified.get('reproduced') is True, ident + ': receipt mismatch')
    manifest = json.loads((extracted / 'manifest.json').read_bytes())
    require(manifest['arguments'][:3] == ['compare', *NAMES], ident + ': wrong packet arguments')
    actual = json.loads(subprocess.check_output([sys.executable, str(DESK / 'csv-cleaner'), *manifest['arguments']],
                                                cwd=extracted))
    require(actual['summary'] == manifest['expected_summary'], ident + ': replay via standalone launcher differs')
    return ident


def run(books, codes, destination):
    result = []
    with TemporaryDirectory() as inputs:
        for code in codes:
            require(code in books, 'unknown chapter: ' + code)
            folder, _ = books[code]
            ids = list(samples(code))
            for ident in ids:
                check_csv(books, ident, Path(inputs))
            result.append({'chapter': code, 'export_replays': len(ids), 'worked_packet': check_packet(folder, code, destination)})
    return result


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--chapter', help='check just this published chapter (e.g. C01)')
    p.add_argument('--keep', type=Path, metavar='NEW_DIR', help='keep worked packets and sheets in a new directory')
    opts = p.parse_args(argv)
    try:
        books = catalog(SHELF)
        codes = [opts.chapter] if opts.chapter else sorted(books)
        require(codes and all(code in books for code in codes), 'no matching published chapters')
        with TemporaryDirectory() as default:
            dest = Path(default) if opts.keep is None else opts.keep.resolve()
            if opts.keep is not None:
                dest.mkdir()
            print(json.dumps(run(books, codes, dest), indent=2))
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError, BadZipFile) as exc:
        print('Round trip not verified: ' + str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
