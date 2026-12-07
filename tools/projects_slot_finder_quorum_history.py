#!/usr/bin/env python3
"""Check the original quorum-clinic changes, without executing anything from the inspected Git repository."""

import argparse
from collections import defaultdict
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SHELF = 'projects/slot-finder/examples/quorum/'
TITLE = re.compile(r'test\(slot-finder\): (Q\d{2})-(\d{4}) ([a-z0-9-]+), .+')


def require(ok, message):
    if not ok:
        raise ValueError(message)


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
    def git(*args):
        return subprocess.run(['git','-c','color.ui=never','-c','log.showSignature=false',*args], cwd=repo,
                              text=True, capture_output=True, check=True).stdout
    def oid(x):
        return git('rev-parse','--verify','--end-of-options',x+'^{commit}').strip()
    start, end = oid(start), oid(end)
    git('merge-base','--is-ancestor',start,end)
    rng = start+'..'+end
    walk = ('log','--reverse','--no-renames','--no-ext-diff')
    fields = '%x1e%H%x1f%P%x1f%T%x1f%an <%ae>%x1f%cn <%ce>%x1f%aI%x1f%cI%x1f%s%x1f%b%x1d'
    history = git(*walk,'--numstat','--format='+fields,rng)
    previous, tree = start, git('rev-parse',start+'^{tree}').strip()
    who = first = last = None
    titles, cases = set(), {}
    for block in history.split('\x1e')[1:]:
        header, stat = block.split('\x1d')
        sha, parent, new_tree, author, committer, at, ct, title, body = header.split('\x1f')
        stats = [s.split('\t') for s in stat.splitlines() if s]
        require(parent == previous and new_tree != tree and stats, 'Empty or nonlinear change: '+sha)
        who = who or author
        require(author == committer == who and 'assistant-assisted' in body and title not in titles, 'Unexpected byline or disclosure: '+sha)
        require(all((not day or s[:10] == day) and (not offset or s[19:] == offset) for s in (at,ct)), 'Wrong local work date or offset: '+sha)
        require(last is None or datetime.fromisoformat(last) <= datetime.fromisoformat(ct), 'Non-monotone committer time')
        first, last, tree, previous = first or at, ct, new_tree, sha
        titles.add(title)
        case = contract(title, stats)
        if case:
            cases[sha] = case
    require(previous == end and titles and (expected is None or len(titles) == expected), 'Unexpected number of originals')
    patch = git(*walk,'-p','--unified=0','--format=%x1e%H',rng,'--',':(glob)'+SHELF+'*/*.jsonl')
    contents, counts, seen = defaultdict(list), defaultdict(int), set()
    for block in patch.split('\x1e')[1:]:
        head, *lines = block.splitlines()
        require(head in cases, 'Unclassified case patch: '+head)
        case = cases.pop(head); code, number, path = case
        raw, inputs = added(lines, case)
        require(number == counts[code]+1 and inputs not in seen, 'Gap, reorder or duplicate input: '+head)
        counts[code] += 1; seen.add(inputs); contents[path].append(raw)
    require(not cases, 'Missing case patches')
    if complete:
        require(counts == {f'Q{i:02}':832 for i in range(1,13)}, 'Incomplete clinic')
    summaries = []
    for code, n in sorted(counts.items()):
        prefix = SHELF+code.lower()+'-'
        paths = sorted(p for p in contents if p.startswith(prefix))
        folders = {p.rsplit('/',1)[0] for p in paths}
        require(len(folders) == 1, 'Conflicting chapter identities')
        folder, = folders
        stored = git('ls-tree','-r','--name-only',end,'--',folder).splitlines()
        require(paths == [p for p in stored if p.endswith('.jsonl')], 'Unexpected shards in final tree')
        digest = sha256()
        for j, path in enumerate(paths):
            lines = contents[path]
            require(len(lines) == min(64,n-64*j), 'Padded or truncated shard: '+path)
            text = ''.join(lines)
            require(text == git('show',end+':'+path), 'Final blob does not match appended records: '+path)
            digest.update((path.rsplit('/',1)[1]+'\0'+text).encode())
        summaries.append({'chapter':code, 'cases':n, 'shards':len(paths), 'sha256':digest.hexdigest()})
    return {'start_exclusive':start,'head_inclusive':end,'originals':len(titles),'case_commits':len(seen),
            'supporting_changes':len(titles)-len(seen),'author_and_committer':who,'first':first,'last':last,'chapters':summaries}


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
