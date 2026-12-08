"""Read-only shared checks for linear, labeled, one-record-per-commit fixture releases."""

from collections import defaultdict
from datetime import datetime
from hashlib import sha256
import subprocess


def require(ok, message):
    if not ok:
        raise ValueError(message)


def audit_series(repo, start, end, *, shelf, contract, added, sizes, span,
                 day=None, offset=None, expected=None, complete=False):
    """Classifiers validate the edition-specific subject/path and added JSON; this walk checks ancestry and blobs."""
    def git(*args):
        return subprocess.run(['git','-c','color.ui=never','-c','log.showSignature=false',*args], cwd=repo,
                              text=True, capture_output=True, check=True).stdout
    def oid(x):
        return git('rev-parse','--verify','--end-of-options',x+'^{commit}').strip()
    start, end = oid(start), oid(end)
    git('merge-base','--is-ancestor',start,end)
    rng = start+'..'+end
    walk = ('log','--reverse','--no-renames','--no-ext-diff','--no-textconv')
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
    patch = git(*walk,'-p','--unified=0','--format=%x1e%H',rng,'--',':(glob)'+shelf+'*/*.jsonl')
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
        require(counts == sizes, 'Incomplete fixture collection')
    summaries = []
    for code, n in sorted(counts.items()):
        prefix = shelf+code.lower()+'-'
        paths = sorted(p for p in contents if p.startswith(prefix))
        folders = {p.rsplit('/',1)[0] for p in paths}
        require(len(folders) == 1, 'Conflicting chapter identities')
        folder, = folders
        stored = git('ls-tree','-r','--name-only',end,'--',folder).splitlines()
        require(paths == [p for p in stored if p.endswith('.jsonl')], 'Unexpected shards in final tree')
        digest = sha256()
        for j, path in enumerate(paths):
            lines = contents[path]
            require(len(lines) == min(span,n-span*j), 'Padded or truncated shard: '+path)
            text = ''.join(lines)
            require(text == git('show',end+':'+path), 'Final blob does not match appended records: '+path)
            digest.update((path.rsplit('/',1)[1]+'\0'+text).encode())
        summaries.append({'chapter':code, 'cases':n, 'shards':len(paths), 'sha256':digest.hexdigest()})
    return {'start_exclusive':start,'head_inclusive':end,'originals':len(titles),'case_commits':len(seen),
            'supporting_changes':len(titles)-len(seen),'author_and_committer':who,'first':first,'last':last,'chapters':summaries}
