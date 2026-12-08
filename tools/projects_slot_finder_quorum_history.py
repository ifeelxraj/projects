#!/usr/bin/env python3
"""Check the original quorum-clinic changes, without executing anything from the inspected Git repository."""

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

if __package__:
    from .projects_fixture_history import audit_series, require
else:
    from projects_fixture_history import audit_series, require

ROOT = Path(__file__).resolve().parents[1]
SHELF = 'projects/slot-finder/examples/quorum/'
TITLE = re.compile(r'test\(slot-finder\): (Q\d{2})-(\d{4}) ([a-z0-9-]+), .+')


def contract(title, stats):
    is_case = any(len(row) == 3 and row[2].startswith(SHELF) and row[2].endswith('.jsonl') for row in stats)
    match = TITLE.fullmatch(title)
    require(bool(match) == is_case, 'Case title and changed data disagree: '+title)
    if not is_case:
        return None
    code, digits, slug = match.groups()
    number = int(digits)
    require(1 <= number <= 832, 'Case number outside its chapter')
    path = f'{SHELF}{code.lower()}-{slug}/slot_finder_quorum_{(number-1)//64+1:03}.jsonl'
    require(stats == [['1', '0', path]], 'Expected exactly one added record in '+path)
    return code, number, path


def added(lines, case):
    code, number, path = case
    row = (number-1) % 64
    require([s for s in lines if s.startswith('+++ ')] == ['+++ b/'+path], 'Incorrect patch destination')
    hunks = [s for s in lines if s.startswith('@@ ')]
    require(len(hunks) == 1 and re.fullmatch(fr'@@ -{row},0 \+{row+1}(?:,1)? @@.*', hunks[0]), 'Not an append: '+path)
    data = [s[1:] for s in lines if s.startswith('+') and not s.startswith('+++ ')]
    require(len(data) == 1, 'Expected a single JSON line')
    c = json.loads(data[0]); i = c['inputs']; e = c['expected']
    require(set(c) == {'id','inputs','expected'} and c['id'] == f'{code}-{number:04}' and i['chapter'] == code, 'Wrong case ID')
    require(set(i) == {'chapter','delay','duration','policy','required'} and set(e) == {'starts','first','relay_only','first_relay','starts_sha256'} and re.fullmatch('[0-9a-f]{64}', e['starts_sha256']), 'Invalid case evidence')
    return data[0]+'\n', json.dumps(i, sort_keys=True, separators=(',', ':'))


def audit(repo, start, end, *, day=None, offset=None, expected=None, complete=False):
    return audit_series(repo, start, end, shelf=SHELF, contract=contract, added=added,
                        sizes={f'Q{i:02}':832 for i in range(1,13)}, span=64,
                        day=day, offset=offset, expected=expected, complete=complete)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('start'); p.add_argument('end'); p.add_argument('--repo',type=Path,default=ROOT)
    p.add_argument('--day',help='check the date engraved in both Git identities (not a UTC conversion)')
    p.add_argument('--offset',help='require the original ISO offset, e.g. +05:30'); p.add_argument('--expect-originals',type=int)
    p.add_argument('--complete',action='store_true',help='require all twelve full 832-query chapters')
    a=p.parse_args()
    try:
        print(json.dumps(audit(a.repo,a.start,a.end,day=a.day,offset=a.offset,expected=a.expect_originals,complete=a.complete),indent=2))
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as e:
        print('History not verified: '+str(e),file=sys.stderr);return 1
    return 0


if __name__=='__main__':
    sys.exit(main())
