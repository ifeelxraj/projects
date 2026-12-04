#!/usr/bin/env python3
"""Read-only audit of the Tapehouse project history. Requires a full clone, not a PR page or a shallow checkout."""
import argparse
import collections
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PRODUCT_START = '32cc4975874a33e304952125c56160fe9cd16cc8'
BOOK_START = 'cdc7ff7a7c081e53cc411f844f53f0bf14008f7c'
BOOKS = {'F': ('finance', 'finance_reserve'), 'M': ('stock-market', 'stock_market_window'),
         'T': ('trading-terminal', 'trading_terminal_ladder'), 'A': ('free-demo-account', 'demo_account_lots')}


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def require(condition, message):
    if not condition:
        raise ValueError(message)


def audit(head, expect=None):
    sha = git('rev-parse', '--verify', '--end-of-options', head+'^{commit}').strip()
    author = git('show', '-s', '--format=%an <%ae>', BOOK_START).strip()
    parent, tree = PRODUCT_START, git('rev-parse', PRODUCT_START+'^{tree}').strip()
    columns = '%x1e%H%x1f%P%x1f%T%x1f%an <%ae>%x1f%cn <%ce>%x1f%at%x1f%ct%x1f%s%x1f%b%x1d'
    history = git('log', '--reverse', '--no-renames', '--numstat', '--format='+columns, PRODUCT_START+'..'+sha)
    cases, signatures, previous, began, total = {}, set(), 0, None, 0
    for row in history.split('\x1e')[1:]:
        meta, diff = row.split('\x1d'); oid, parents, new_tree, by, committer, at, ct, title, body = meta.split('\x1f')
        require(parents == parent and tree != new_tree, 'Not a linear, nonempty product range: '+oid)
        require(by == committer == author and at == ct and int(ct) >= previous, 'Unexpected byline or times: '+oid)
        require('assistant-assisted' in body and title not in signatures, 'Missing provenance or repeated subject: '+oid)
        signatures.add(title); total += 1
        files = [s.split('\t') for s in diff.splitlines() if s]
        require(bool(files), 'Missing change summary: '+oid)
        if any('/practice/' in f[-1] and f[-1].endswith('.jsonl') for f in files):
            m = re.fullmatch(r'test\(([-a-z]+)\): ([FMTA])-(\d{4}) .+', title)
            require(m is not None and began is not None, 'Unlabelled or misplaced case: '+oid)
            slug, prefix, digits = m.groups(); n = int(digits); book, stem = BOOKS[prefix]
            path = f'projects/{book}/practice/{stem}_{(n-1)//80+1:03}.jsonl'
            require(slug == book and 1 <= n <= 6240 and files == [['1', '0', path]], 'Not a single case addition: '+oid)
            cases[oid] = prefix+'-'+digits
        if oid == BOOK_START:
            began = total
        parent, tree, previous = oid, new_tree, int(ct)
    require(parent == sha and began == 19, 'Use the assigned delivery head (second parent of the unsquashed merge).')
    # Independently read the actual added JSON, not just commit messages or final file counts.
    diff = git('log', '--reverse', '-p', '--no-ext-diff', '--no-renames', '--unified=0', '--format=%x1e%H',
               BOOK_START+'..'+sha, '--', 'projects/*/practice/*.jsonl')
    found = collections.Counter(); seen = set()
    for row in diff.split('\x1e')[1:]:
        lines = row.splitlines(); oid = lines[0]; additions = [s[1:] for s in lines if s.startswith('+{')]
        require(len(additions) == 1, 'Not exactly one JSON addition: '+oid)
        c = json.loads(additions[0]); key = c.get('id'); require(key == cases.get(oid) and key not in seen and c.get('expected'), 'Case mismatch: '+oid)
        seen.add(key); found[BOOKS[key[0]][0]] += 1
    require(len(seen) == len(cases) == 24960 and all(found[b] == 6240 for b, _ in BOOKS.values()), 'Incomplete book coverage.')
    if expect is not None:
        require(total == expect, f'Expected {expect} original product commits; found {total}.')
    return {'product_start_exclusive': PRODUCT_START, 'fieldbook_start_exclusive': BOOK_START, 'head_inclusive': sha,
            'original_commits': total, 'first_delivery': began, 'followup': total-began,
            'generated_case_commits': len(cases), 'followup_features_tests_distribution_handoff': total-began-len(cases),
            'verified_cases_by_folder': dict(found), 'author_and_committer': author,
            'metric': 'Git originals, excluding GitHub merge commits. This does not measure profile credit.'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('head', nargs='?', default='HEAD', help='Assigned branch tip or the unsquashed merge’s second parent')
    p.add_argument('--expect-originals', type=int)
    a = p.parse_args()
    try:
        print(json.dumps(audit(a.head, a.expect_originals), indent=2))
    except (ValueError, subprocess.CalledProcessError, KeyError) as exc:
        print('History not verified: '+str(exc), file=sys.stderr); return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
