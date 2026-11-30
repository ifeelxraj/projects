#!/usr/bin/env python3
"""Plan an evening fast-forward of already-authored commits. Never invent a commit."""

import argparse
import json
import os
from pathlib import Path
import random
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone


BRANCH = 'arena/b0d3de78-projects'
BASE = 'main'
REPO = 'ifeelxraj/projects'
OUTBOX = 'evening-commit-outbox'
SIZES = (100, 150, 200, 250, 300)
OID = r'[0-9a-f]{40}'
BUNDLE = re.compile(rf'ready-({OID})\.bundle')
SUBJECT = re.compile(r'^(feat|fix|test|docs|refactor|chore)(\([^)]+\))?!?: \S')
BLOCKED = ('.github/', 'tools/projects_evening_', 'tools/tests/test_projects_evening_', '.gitmodules', '.gitattributes', '.lfsconfig')


class Blocked(Exception):
    """No publish is safe from the observed state."""


def call(*args, cwd=None):
    return subprocess.check_output(args, cwd=cwd, text=True).strip()


def git(*args, cwd=None):
    return call('git', '-c', 'core.hooksPath=/dev/null', *args, cwd=cwd)


def ancestor(older, newer, cwd=None):
    p = subprocess.run(['git', 'merge-base', '--is-ancestor', older, newer], cwd=cwd,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if p.returncode not in (0, 1):
        raise Blocked('Cannot establish queue ancestry; use a full checkout.')
    return p.returncode == 0


def known(sha, cwd=None):
    return subprocess.run(['git', 'cat-file', '-e', sha + '^{commit}'], cwd=cwd,
                          stderr=subprocess.DEVNULL).returncode == 0


def choose_size(repo, day, available):
    """Uniform pseudo-random choice amongst full batches; stable on a same-day retry."""
    choices = [n for n in SIZES if n <= available]
    return random.Random(f'evening-v1:{repo}:{day}').choice(choices) if choices else 0


def linear_batch(base, head, limit=None, cwd=None):
    """Inspect only Git objects, not commands or hooks from the queued trees."""
    if not ancestor(base, head, cwd):
        raise Blocked('Queue diverged from the assigned branch; nothing was overwritten.')
    commits = git('rev-list', '--reverse', '--first-parent', f'{base}..{head}', cwd=cwd).splitlines()
    if limit is not None:
        commits = commits[:limit]
    parent = base
    for sha in commits:
        parents, subject = git('show', '-s', '--format=%P%n%s', sha, cwd=cwd).split('\n', 1)
        if parents != parent or not SUBJECT.match(subject):
            raise Blocked(f'{sha[:12]} is not a single-parent conventional commit.')
        files = git('diff', '--no-renames', '--name-only', '-z', parent, sha, cwd=cwd).split('\0')
        if not any(files) or any(f.startswith(BLOCKED) for f in files):
            raise Blocked(f'{sha[:12]} is empty or changes publication controls. Use an ordinary reviewed PR instead.')
        git('diff', '--check', parent, sha, cwd=cwd)
        parent = sha
    return commits


def bundle_tip(file, cwd=None):
    git('bundle', 'verify', str(file), cwd=cwd)
    ref = 'refs/heads/' + BRANCH
    advertised = git('bundle', 'list-heads', str(file), cwd=cwd)
    if not re.fullmatch(rf'{OID} {re.escape(ref)}', advertised):
        raise Blocked('The bundle must contain only the assigned branch ref.')
    git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', str(file), ref, cwd=cwd)
    return advertised.split()[0]


def remote_tip():
    result = git('ls-remote', '--exit-code', 'origin', 'refs/heads/' + BRANCH)
    return result.split()[0]


def repository():
    url = git('remote', 'get-url', 'origin').removesuffix('.git')
    if url not in (f'https://github.com/{REPO}', f'git@github.com:{REPO}',
                   f'ssh://git@github.com/{REPO}'):
        raise Blocked('This publisher is restricted to the projects repository.')
    return REPO


def inventory(repo):
    # List first: distinguish a genuinely absent outbox from an auth or network error.
    raw = call('gh', 'api', '--paginate', f'repos/{repo}/releases?per_page=100', '--jq',
               f'.[] | select(.tag_name == "{OUTBOX}") | [.id, .draft] | @tsv')
    if not raw:
        return None
    rid, draft = raw.split('\t')
    if draft != 'true' or not rid.isdigit():
        raise Blocked('The outbox must be one unpublished draft release.')
    names = call('gh', 'api', '--paginate', f'repos/{repo}/releases/{rid}/assets?per_page=100',
                 '--jq', '.[] | .name')
    return set(names.splitlines())


def pending(names, base):
    return sorted(m[1] for name in names if (m := BUNDLE.fullmatch(name))
                  and not (known(m[1]) and ancestor(m[1], base)))


def checkout_guard():
    if git('branch', '--show-current') != BRANCH or git('status', '--porcelain'):
        raise Blocked('Expected a clean checkout on the assigned branch.')


def stage(repo):
    checkout_guard()
    base, head = remote_tip(), git('rev-parse', 'HEAD')
    if not known(base):
        raise Blocked('Fetch the latest assigned branch before queueing work.')
    n = len(linear_batch(base, head))
    if not n:
        print('No unpublished commits to queue.')
        return
    names = inventory(repo)
    for sha in pending(names or (), base):
        if not known(sha) or not ancestor(sha, head):
            raise Blocked('An earlier queued tip is not included. Nothing was replaced.')
    name = f'ready-{head}.bundle'
    if name in (names or ()):
        print('This exact tip is already queued.')
        return
    subprocess.run(['make', 'verify'], check=True)
    checkout_guard()
    if git('rev-parse', 'HEAD') != head or remote_tip() != base:
        raise Blocked('Branch moved during checks; queue the new range instead.')
    with tempfile.TemporaryDirectory() as space:
        bundle = Path(space) / name
        git('bundle', 'create', str(bundle), 'refs/heads/' + BRANCH, '^' + base)
        git('bundle', 'verify', str(bundle))
        if names is None:
            call('gh', 'release', 'create', OUTBOX, '--repo', repo, '--draft', '--target', BRANCH,
                 '--title', 'Evening commit outbox (keep draft)', '--notes',
                 'Immutable bundles of prepared repository work and nightly batch reservations. Do not publish this draft.')
        call('gh', 'release', 'upload', OUTBOX, str(bundle), '--repo', repo)
    print(f'Queued {n} checked commits, without pushing or replacing a branch.')


def plan(repo, day, directory):
    base = git('rev-parse', 'refs/remotes/origin/' + BRANCH)
    main = git('rev-parse', 'refs/remotes/origin/' + BASE)
    names = inventory(repo) or set()
    result = dict(day=day, base=base, main=main, count=0, available=0, head='', state='holding')
    if f'batch-{day}.json' in names:
        return {**result, 'state': 'already reserved; no second push'}
    tips = pending(names, base)
    if not tips:
        return result
    if not ancestor(base, main):
        raise Blocked('The assigned branch has unpublished-to-main work. Finish its checked PR first.')
    with tempfile.TemporaryDirectory() as tmp:
        for sha in tips:
            name = f'ready-{sha}.bundle'
            call('gh', 'release', 'download', OUTBOX, '--repo', repo, '--pattern', name, '--dir', tmp)
            if bundle_tip(Path(tmp) / name) != sha:
                raise Blocked('Bundle filename does not match the advertised commit.')
        heads = [h for h in tips if all(ancestor(t, h) for t in tips)]
        if len(heads) != 1 or not ancestor(base, heads[0]):
            raise Blocked('Queue is not one fast-forward history; no branch changed.')
        available = int(git('rev-list', '--first-parent', '--count', base + '..' + heads[0]))
        count = choose_size(repo, day, available)
        result.update(available=available, count=count)
        if count:
            head = linear_batch(base, heads[0], count)[-1]
            if directory is not None:
                directory.mkdir(parents=True, exist_ok=True)
                # A temporary non-branch ref names the tip; no remote ref is changed.
                git('update-ref', 'refs/evening/local-candidate', head, '0' * 40)
                try:
                    git('bundle', 'create', str(directory / 'batch.bundle'), 'refs/evening/local-candidate', '^' + base)
                finally:
                    git('update-ref', '-d', 'refs/evening/local-candidate', head)
            result.update(head=head, state='ready')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['stage', 'plan'])
    parser.add_argument('--batch-dir', type=Path, help='also export the selected commit objects for CI')
    args = parser.parse_args()
    repo = repository()
    if args.command == 'stage':
        stage(repo)
        return
    day = datetime.now(timezone.utc).date().isoformat()
    result = plan(repo, day, args.batch_dir)
    print(json.dumps(result, sort_keys=True))
    if os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as out:
            for k in ('day', 'base', 'main', 'count', 'head'):
                print(f'{k}={result[k]}', file=out)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as out:
            print(f"### Evening push · {day} UTC\n\n{result['state']}. Ready commits: {result['available']}; selected: {result['count']}.", file=out)


if __name__ == '__main__':
    try:
        main()
    except (Blocked, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'Evening publisher stopped: {error}')
