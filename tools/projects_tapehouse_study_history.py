#!/usr/bin/env python3
"""Read-only evidence for a scenario-shelf release. START is exclusive; HEAD is the assigned branch tip, not a merge."""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SERIES = {
    'D': ('finance', 'payoff', 'finance_payoff', 840),
    'P': ('stock-market', 'drawdown', 'stock_market_drawdown', 840),
    'E': ('trading-terminal', 'execution', 'trading_terminal_execution', 800),
}
LIQUIDITY = {
    'C': ('finance', 'calendar', 'finance_cash_calendar', 1260),
    'V': ('stock-market', 'benchmark', 'stock_market_benchmark', 1200),
    'B': ('trading-terminal', 'bracket', 'trading_terminal_bracket', 1200),
    'U': ('free-demo-account', 'unitreturn', 'demo_account_unit_return', 1320),
}
RESEARCH = {
    'G': ('finance', 'sinking', 'finance_sinking_fund', 2496),
    'R': ('stock-market', 'tailrisk', 'stock_market_tail_risk', 2496),
    'X': ('trading-terminal', 'exitdepth', 'trading_terminal_exit_depth', 2496),
    'L': ('free-demo-account', 'lotrelief', 'demo_account_lot_relief', 2496),
}
EDITIONS = {'scenario': SERIES, 'liquidity': LIQUIDITY, 'research': RESEARCH}


def shard_lengths(n):
    return [min(40, n-start) for start in range(0, n, 40)]


def require(ok, message):
    if not ok:
        raise ValueError(message)


def stamp(t):
    return datetime.fromtimestamp(int(t), timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def case_change(title, files, series=SERIES):
    """Classify the actual path change first. A case subject alone is not a data commit."""
    study = any('/studies/' in f[-1] and f[-1].endswith('.jsonl') for f in files)
    match = re.fullmatch(r'test\(([a-z-]+)\): ([A-Z])-(\d{4}) .+', title)
    require(bool(match) == study, 'Study subject and changed material disagree: ' + title)
    if not study:
        return None
    slug, prefix, digits = match.groups()
    require(prefix in series, 'Case belongs to another delivery: ' + title)
    project, lab, stem, size = series[prefix]
    n = int(digits)
    path = f'projects/{project}/studies/{lab}/{stem}_{(n-1)//40+1:03}.jsonl'
    require(1 <= n <= size and slug == project and files == [['1', '0', path]],
            'Expected one new record in its own shard: ' + title)
    return prefix, n, path


def record_patch(lines, contract):
    prefix, n, path = contract
    j = (n-1) % 40
    require([s for s in lines if s.startswith('+++ ')] == ['+++ b/'+path], 'Wrong patch path: '+path)
    hunks = [s for s in lines if s.startswith('@@ ')]
    require(len(hunks) == 1 and re.fullmatch(fr'@@ -{j},0 \+{j+1}(?:,1)? @@.*', hunks[0]),
            'Record was not appended in order: '+path)
    additions = [s[1:] for s in lines if s.startswith('+') and not s.startswith('+++ ')]
    require(len(additions) == 1, 'Expected one added record: '+path)
    raw = additions[0]
    c = json.loads(raw)
    require(isinstance(c, dict) and set(c) == {'id', 'inputs', 'expected'} and c['id'] == f'{prefix}-{n:04}',
            'Added record ID/schema differs from its change: '+path)
    require(all(isinstance(c[k], dict) and c[k] for k in ('inputs', 'expected')), 'Missing inputs or result: '+path)
    return raw+'\n', json.dumps(c['inputs'], sort_keys=True, separators=(',', ':'))


def audit(repo, start, head, expect=None, day=None, complete=False, edition='scenario'):
    series = EDITIONS[edition]
    def git(*args):
        return subprocess.run(['git', '-c', 'color.ui=never', '-c', 'log.showSignature=false', *args],
                              cwd=repo, text=True, capture_output=True, check=True).stdout
    def resolve(name):
        return git('rev-parse', '--verify', '--end-of-options', name+'^{commit}').strip()
    start, head = resolve(start), resolve(head)
    between = start+'..'+head
    git('merge-base', '--is-ancestor', start, head)
    by = git('show', '-s', '--format=%an <%ae>', start).strip()
    fields = '%x1e%H%x1f%P%x1f%T%x1f%an <%ae>%x1f%cn <%ce>%x1f%at%x1f%ct%x1f%s%x1f%b%x1d'
    logs = ('log', '--reverse', '--no-ext-diff', '--no-renames')
    meta = git(*logs, '--numstat', '--format='+fields, between)
    previous, tree, titles, contracts = start, git('rev-parse', start+'^{tree}').strip(), set(), {}
    first, last = None, 0
    for entry in meta.split('\x1e')[1:]:
        header, stat = entry.split('\x1d')
        oid, parents, new_tree, author, committer, at, ct, title, body = header.split('\x1f')
        files = [r.split('\t') for r in stat.splitlines() if r]
        require(parents == previous and new_tree != tree and files, 'Empty, merged or nonlinear original: '+oid)
        require(author == committer == by and at == ct and int(ct) >= last, 'Unexpected byline or clock: '+oid)
        require(not day or stamp(ct)[:10] == day, 'Original outside requested UTC day: '+oid)
        require('assistant-assisted' in body and title not in titles, 'Missing disclosure or repeated subject: '+oid)
        titles.add(title)
        contract = case_change(title, files, series)
        if contract:
            contracts[oid] = contract
        previous, tree, last = oid, new_tree, int(ct)
        if first is None:
            first = last
    total = len(titles)
    require(total and previous == head, 'Use the original branch tip, not an empty range or the landing merge.')
    require(expect is None or total == expect, f'Expected {expect} originals; found {total}.')
    patches = git(*logs, '-p', '--unified=0', '--format=%x1e%H', between, '--', ':(glob)projects/*/studies/*/*.jsonl')
    counts, seen, contents = Counter(), set(), defaultdict(list)
    for section in patches.split('\x1e')[1:]:
        lines = section.splitlines()
        oid = lines[0]
        require(oid in contracts, 'Unclassified data patch: '+oid)
        contract = contracts.pop(oid)
        prefix, n, path = contract
        raw, params = record_patch(lines, contract)
        counts[prefix] += 1
        require(n == counts[prefix] and (prefix, params) not in seen, 'Repeated inputs, gap or out-of-order case: '+oid)
        seen.add((prefix, params))
        contents[path].append(raw)
    require(not contracts, 'Data changes missing from patch walk.')
    if complete:
        require(counts == {k: v[3] for k, v in series.items()}, 'Incomplete scenario shelf.')
    digests = {}
    for prefix, (slug, lab, _, _) in series.items():
        folder = f'projects/{slug}/studies/{lab}/'
        paths = sorted(p for p in contents if p.startswith(folder))
        if not paths:
            continue
        require(git('ls-tree', '-r', '--name-only', head, '--', folder).splitlines() == paths, 'Unexpected shard set: '+folder)
        require([len(contents[p]) for p in paths] == shard_lengths(counts[prefix]),
                'Missing rows or padding in a reference shard: '+folder)
        digest = hashlib.sha256()
        for p in paths:
            text = ''.join(contents[p])
            require(git('show', head+':'+p) == text, 'Final blob differs from historical additions: '+p)
            digest.update((p+'\0'+text).encode())
        digests[lab] = {'observations': counts[prefix], 'shards': len(paths), 'sha256': digest.hexdigest()}
    return {'start_exclusive': start, 'head_inclusive': head, 'nonempty_originals': total,
            'generated_reference_commits': len(seen), 'other_changes': total-len(seen), 'series': digests,
            'author_and_committer': by, 'first_utc': stamp(first), 'last_utc': stamp(last)}


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('start'); p.add_argument('head')
    p.add_argument('--repo', type=Path, default=ROOT, help='Local repository or independent bare fetch')
    p.add_argument('--expect-originals', type=int)
    p.add_argument('--day', help='Require every original author/committer timestamp to be on this YYYY-MM-DD UTC')
    p.add_argument('--edition', choices=tuple(EDITIONS), default='scenario',
                   help='Select one delivery; earlier or later reference records must not appear in its range.')
    p.add_argument('--complete', action='store_true', help='Require all series in the chosen delivery')
    a = p.parse_args(argv)
    try:
        print(json.dumps(audit(a.repo, a.start, a.head, a.expect_originals, a.day, a.complete, a.edition), indent=2))
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as exc:
        print('History not verified: '+str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
