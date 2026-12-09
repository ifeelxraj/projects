#!/usr/bin/env python3
"""Read-only Git audit for the Jarvis release. Pass an exclusive start and the last *original*."""

import argparse
from collections import defaultdict
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
SHELF = 'projects/jarvis/examples/focus-lab/'
MODES = ('listed', 'overrun', 'handoff', 'walk-in', 'rush')
DESKS = json.loads(Path(__file__).with_name('jarvis-desks.json').read_bytes())
SLUGS = [desk['slug'] + '-' + mode for desk in DESKS for mode in MODES]
TITLE = re.compile(r'test\(jarvis-focus\): (J\d{2})-(\d{4}) ([a-z0-9-]+), block (\d+)m, cutoff ([+-]\d+), estimate ([+-]\d+), (low|normal|high)')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_append(title, stats, patch):
    """Classify and verify one case's real patch; never count a label or a final-tree row on its own."""
    actual = any(len(row) == 3 and row[2].startswith(SHELF) and row[2].endswith('.jsonl') for row in stats)
    match = TITLE.fullmatch(title)
    require(bool(match) == actual, 'Case title and changed files disagree: ' + title)
    if not match:
        return None
    code, number, slug, block, shift, extra, urgency = match.groups()
    n, j = int(number), int(code[1:])
    require(1 <= j <= len(SLUGS) and slug == SLUGS[j-1] and 1 <= n <= 882, 'Unknown case or workload')
    path = f'{SHELF}{code.lower()}-{slug}/jarvis_focus_{1+(n-1)//98:03}.jsonl'
    require(stats == [['1','0',path]], 'A case must add just one line in its proper shard')
    lines = patch.splitlines()
    require([v for v in lines if v.startswith('+++ ')] == ['+++ b/' + path], 'Wrong added file')
    ix = (n-1) % 98
    hunks = [v for v in lines if v.startswith('@@ ')]
    require(len(hunks) == 1 and re.fullmatch(fr'@@ -{ix},0 \+{ix+1}(?:,1)? @@.*', hunks[0]), 'Not an in-order append')
    plus = [v[1:] for v in lines if v.startswith('+') and not v.startswith('+++ ')]
    require(len(plus) == 1, 'Expected one added record')
    raw, = plus
    c = json.loads(raw)
    require(raw == json.dumps(c, ensure_ascii=False, separators=(',',':'), allow_nan=False) and set(c) == {'id','input','expected'} and c['id'] == f'{code}-{number}', 'Bad identity or noncanonical case bytes')
    i, e = c['input'], c['expected']; a = n-1
    require(set(i) == {'minutes','shift','extra','urgency','physical'} and re.fullmatch(r'[a-f0-9]{64}',i['physical']), 'Invalid physical signature')
    values = (i['minutes'],i['shift'],i['extra'],i['urgency'])
    axes = ((10,15,22,30,45,60,90)[a//126],(-12,-6,-1,0,1,6,12)[(a//18)%7],(-4,-2,0,2,5,9)[(a//3)%6],('low','normal','high')[a%3])
    require(all(type(v) is int for v in values[:3]) and values == axes == (int(block),int(shift),int(extra),urgency), 'Input does not match the historical subject or ordinal')
    require(set(e) == {'ids','used','points','optima','feasible'} and isinstance(e['ids'],list), 'Bad expected schedule')
    ids = e['ids']; require(all(type(v) is int and 1 <= v <= 6 for v in ids) and len(set(ids)) == len(ids), 'Invalid or repeated task')
    require(all(type(e[v]) is int for v in ('used','points','optima','feasible')) and len(ids) <= e['used'] <= i['minutes'] and len(ids) <= e['points'] <= 5*len(ids) and 1 <= e['optima'] <= e['feasible'] <= 64, 'Invalid score, time or feasible set count')
    return code,n,path,(raw+'\n').encode(),i['physical']


def audit(repo, start, head, expect=None, complete=False, day=None):
    def git(*args):
        return subprocess.check_output(['git','-c','color.ui=never','-c','log.showSignature=false',*args],cwd=repo)
    def oid(ref): return git('rev-parse','--verify','--end-of-options',ref+'^{commit}').decode().strip()
    start, head = oid(start), oid(head)
    git('merge-base','--is-ancestor',start,head)
    previous, tree = start, git('rev-parse',start+'^{tree}').decode().strip()
    titles, physical, content, counts = set(),set(),defaultdict(bytearray),defaultdict(int)
    who = first = last = None
    fmt = '%x1e%H%x1f%P%x1f%T%x1f%an <%ae>%x1f%cn <%ce>%x1f%aI%x1f%cI%x1f%s%x1f%b%x1d'
    args = ['git','-c','color.ui=never','-c','log.showSignature=false','log','--reverse','--no-renames','--no-ext-diff','--no-textconv','--unified=0','--patch','--numstat','--format='+fmt,start+'..'+head]
    def process(block):
        nonlocal previous,tree,who,first,last
        header, diff = block.decode('utf8').split('\x1d',1)
        sha,parent,tr,author,committer,at,ct,title,body = header.split('\x1f')
        stat, _, patch = diff.partition('diff --git ')
        stats = [s.split('\t') for s in stat.splitlines() if s]
        require(parent == previous and tr != tree and stats and all(len(v)==3 for v in stats), 'Empty or nonlinear commit: '+sha)
        who = who or author
        require(title not in titles and who == author == committer and 'assistant-assisted' in body, 'Bad byline, duplicate subject or missing disclosure: '+sha)
        if day:
            require(all(v[:10] == day and v.endswith('+00:00') for v in (at, ct)), 'Unexpected UTC work day: '+sha)
        require(last is None or datetime.fromisoformat(ct) >= datetime.fromisoformat(last), 'Nonmonotone commit clock')
        first, last = first or at, ct
        case = check_append(title, stats, patch)
        if case:
            code,n,path,raw,sig = case
            require(n == counts[code]+1 and sig not in physical, 'Repeated physical query or out-of-order ID: '+sha)
            counts[code] += 1; physical.add(sig); content[path].extend(raw)
        titles.add(title); previous,tree = sha,tr
    with subprocess.Popen(args,cwd=repo,stdout=subprocess.PIPE) as p:
        try:
            block = bytearray()
            for line in p.stdout:
                if line.startswith(b'\x1e'):
                    if block: process(block)
                    block = bytearray(line[1:])
                else: block.extend(line)
            if block: process(block)
            require(p.wait()==0, 'git log failed')
        except BaseException:
            p.kill();p.wait();raise
    require(previous == head and (expect is None or len(titles)==expect),'End SHA or commit count mismatch')
    if complete: require(counts == {f'J{j:02}':882 for j in range(1,86)}, 'Incomplete focus corpus')
    files = sorted(content)
    actual = git('ls-tree','-r','--name-only',head,'--',SHELF).decode().splitlines()
    require(files == sorted(v for v in actual if v.endswith('.jsonl')), 'Unexpected or missing final shard')
    # Batch the blob reads and compare the final bytes with the stream of historical additions.
    payload = subprocess.run(['git','cat-file','--batch'],cwd=repo,input=''.join(f'{head}:{name}\n' for name in files).encode(),capture_output=True,check=True).stdout
    pos=0;digests={};shards=defaultdict(int)
    for path in files:
        stop=payload.index(b'\n',pos);fields=payload[pos:stop].split();require(len(fields)==3 and fields[1]==b'blob','Not a published blob: '+path)
        size=int(fields[2]);pos=stop+1;raw=payload[pos:pos+size];pos+=size;require(payload[pos:pos+1]==b'\n','Malformed batch result');pos+=1
        require(raw==content[path],'Historical appends differ from published blob: '+path)
        code=path[len(SHELF):len(SHELF)+3].upper();digest=digests.setdefault(code,sha256());digest.update(path.rsplit('/',1)[1].encode()+b'\0'+raw);shards[code]+=1
    require(pos==len(payload),'Extra blob data')
    return dict(start_exclusive=start,head_inclusive=head,originals=len(titles),case_commits=len(physical),supporting_changes=len(titles)-len(physical),author_and_committer=who,first=first,last=last,chapters=[dict(chapter=k,cases=counts[k],shards=shards[k],sha256=digests[k].hexdigest()) for k in sorted(counts)])


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('start');p.add_argument('head');p.add_argument('--repo',type=Path,default=ROOT);p.add_argument('--day');p.add_argument('--expect-originals',type=int);p.add_argument('--complete',action='store_true');a=p.parse_args()
    try: print(json.dumps(audit(a.repo,a.start,a.head,a.expect_originals,a.complete,a.day),indent=2))
    except (ValueError,TypeError,KeyError,OSError,subprocess.CalledProcessError) as e:
        print('Jarvis history not verified: '+str(e),file=sys.stderr);return 1
    return 0


if __name__=='__main__': sys.exit(main())
