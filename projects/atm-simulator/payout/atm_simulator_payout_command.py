"""Read-only drawer command; quantities are notes, amounts and face values are integer cents."""

import argparse
import json
import re
import sys
from .atm_simulator_payout_reserve import held_quote
from .atm_simulator_payout import Drawer, POLICIES, quote


def natural(text):
    if not re.fullmatch(r'[0-9]{1,9}', text): raise argparse.ArgumentTypeError('use unsigned integer cents or counts')
    return int(text)


def cassette(text):
    parts = text.split(':')
    if len(parts) != 2: raise argparse.ArgumentTypeError('use FACE_IN_CENTS:COUNT')
    return tuple(map(natural, parts))


def main(argv=None, *, out=None, err=None):
    p = argparse.ArgumentParser(prog='atm-simulator-payout', description=__doc__)
    p.add_argument('amount', type=natural, help='positive integer cents to quote')
    p.add_argument('--cassette', action='append', required=True, type=cassette, metavar='CENTS:COUNT')
    p.add_argument('--policy', choices=POLICIES, default=POLICIES[0])
    p.add_argument('--hold',action='append',type=cassette,default=[],metavar='CENTS:COUNT',help='physically reserve these notes')
    p.add_argument('--max-notes', type=natural, help='maximum notes across the entire payout (zero is valid)')
    p.add_argument('--require-ready', action='store_true', help='return 3 for a valid declined quote')
    a = p.parse_args(argv)
    try:
        faces, counts = zip(*sorted(a.cassette, reverse=True))
        d = Drawer(faces, counts)
        details = {}
        if a.hold:
            evidence, details = held_quote(d, a.amount, a.hold, policy=a.policy, cap=a.max_notes)
        else:
            evidence = quote(d, a.amount, policy=a.policy, cap=a.max_notes)
        result = dict(amount_cents=a.amount, faces=list(faces), stock=list(counts), policy=a.policy,
                      max_notes=a.max_notes, quote=evidence, **details)
        print(json.dumps(result, sort_keys=True), file=out or sys.stdout)
        return 3 if a.require_ready and evidence['outcome'] != 'ready' else 0
    except (ValueError, OSError) as exc:
        print('No quote: '+str(exc), file=err or sys.stderr)
        return 2
