#!/usr/bin/env python3
"""Read a GitHub profile day. This does not count local commits or publish anything."""

import argparse
import datetime as dt
import json
import re
import subprocess
import sys


QUERY = """query($login:String!, $start:DateTime!, $end:DateTime!) {
  user(login:$login) { login contributionsCollection(from:$start,to:$end) {
    totalCommitContributions totalPullRequestContributions
    contributionCalendar { weeks { contributionDays { date contributionCount } } }
    commitContributionsByRepository(maxRepositories:25) {
      repository { nameWithOwner } contributions(first:3) { nodes { commitCount } }
    }
  } }
}"""


def day_value(raw):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', raw):
        raise ValueError('Use an ISO day such as 2026-12-04.')
    return dt.date.fromisoformat(raw).isoformat()


def count(n):
    if type(n) is not int or n < 0:
        raise ValueError('Missing or invalid GitHub contribution count.')
    return n


def report(payload, day, goal=None):
    """Never substitute calendar activity, per-repo sums or Git history for the profile total."""
    day = day_value(day)
    if payload.get('errors') or not (payload.get('data') or {}).get('user'):
        raise ValueError('GitHub did not return a readable profile for this login.')
    user = payload['data']['user']
    c = user['contributionsCollection']
    activity = [d['contributionCount'] for w in c['contributionCalendar']['weeks']
                for d in w['contributionDays'] if d['date'] == day]
    if len(activity) != 1:
        raise ValueError('GitHub did not return exactly one calendar entry for that date.')
    personal = count(c['totalCommitContributions'])
    rows = [{'repository': r['repository']['nameWithOwner'],
             'commit_contributions': sum(count(n['commitCount']) for n in r['contributions']['nodes'])}
            for r in c['commitContributionsByRepository']]
    summary = {'login': user['login'], 'day': day, 'commit_contributions': personal,
               'calendar_contributions': count(activity[0]),
               'pull_request_contributions': count(c['totalPullRequestContributions']),
               'visible_repository_breakdown': rows}
    if goal is not None:
        if count(goal) < 1:
            raise ValueError('Use a positive goal.')
        summary.update(goal=goal, remaining=max(0, goal-personal))
    return summary


def fetch(login, day):
    cmd = ['gh', 'api', 'graphql', '-f', 'query='+QUERY, '-f', 'login='+login,
           '-f', 'start='+day+'T00:00:00Z', '-f', 'end='+day+'T23:59:59Z']
    return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=30).stdout)


def describe(r):
    lines = [f"@{r['login']} · {r['day']} · observed {r['observed_at']}",
             f"Personal commit contributions: {r['commit_contributions']:,}",
             f"All calendar contributions: {r['calendar_contributions']:,} (PR contributions: {r['pull_request_contributions']:,})"]
    if 'goal' in r:
        lines.append(f"Profile goal: {r['goal']:,} · remaining on this reading: {r['remaining']:,}")
    for row in r['visible_repository_breakdown']:
        lines.append(f"  {row['repository']}: {row['commit_contributions']:,} commit contributions")
    lines.append('This is GitHub’s current index, not a count of pushes or a prediction of later credit.')
    return '\n'.join(lines)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('login', help='GitHub username (not an email or token)')
    p.add_argument('day', type=day_value, help='GitHub calendar date, YYYY-MM-DD')
    p.add_argument('--goal', type=int, help='Optional personal commit-contribution target')
    p.add_argument('--json', action='store_true', help='Return a machine-readable observation')
    args = p.parse_args(argv)
    if args.goal is not None and args.goal <= 0:
        p.error('Use a positive --goal.')
    try:
        r = report(fetch(args.login, args.day), args.day, args.goal)
        r['observed_at'] = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        print(json.dumps(r, indent=2) if args.json else describe(r))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as exc:
        message = 'GitHub query failed; check your gh connection and try again later.' if isinstance(exc, subprocess.SubprocessError) else str(exc)
        print('No profile count reported: '+message, file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
