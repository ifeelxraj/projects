"""Exact bounded cash-drawer quotes. No bank, account, PIN, currency conversion or side effects."""

from collections import defaultdict
from dataclasses import dataclass
from functools import lru_cache

POLICIES = ('fewest-large', 'fewest-small', 'reserve-small', 'reserve-large')


def integer(x, lo, hi, label):
    if type(x) is not int or not lo <= x <= hi:
        raise ValueError(f'{label} must be an integer from {lo} through {hi}')
    return x


@dataclass(frozen=True)
class Drawer:
    faces: tuple
    counts: tuple

    def __post_init__(self):
        if not isinstance(self.faces, tuple) or not isinstance(self.counts, tuple):
            raise ValueError('use immutable face and count tuples')
        if len(self.faces) != len(self.counts) or not 1 <= len(self.faces) <= 4:
            raise ValueError('supply one to four cassettes')
        for f, n in zip(self.faces, self.counts):
            integer(f, 1, 1000000, 'face in cents')
            integer(n, 0, 12, 'notes in cassette')
        if tuple(sorted(set(self.faces), reverse=True)) != self.faces:
            raise ValueError('face values must be distinct and in descending order')

    @property
    def balance(self):
        return sum(f*n for f, n in zip(self.faces, self.counts))


def halves(faces, counts):
    rows = [(0, ())]
    for f, stock in zip(faces, counts):
        rows = [(value+f*n, prefix+(n,)) for value, prefix in rows for n in range(stock+1)]
    return rows


@lru_cache(maxsize=32)
def split(drawer):
    cut = len(drawer.faces)//2
    index = defaultdict(list)
    for value, use in halves(drawer.faces[cut:], drawer.counts[cut:]):
        index[value].append(use)
    return halves(drawer.faces[:cut], drawer.counts[:cut]), dict(index)


def rank(use, policy):
    n = sum(use)
    large_first = tuple(-x for x in use)
    if policy == 'fewest-large': return (n, large_first)
    if policy == 'fewest-small': return (n, tuple(-x for x in reversed(use)))
    if policy == 'reserve-small': return (use[-1], n, large_first)
    return (use[0], n, large_first)


def quote(drawer, amount, *, policy='fewest-large', cap=None):
    """Return a JSON-ready value. A cap filters whole plans, not individual cassettes."""
    integer(amount, 1, 48000001, 'requested cents')
    if cap is not None: integer(cap, 0, 48, 'maximum notes')
    if policy not in POLICIES: raise ValueError('unknown payout policy')
    left, right = split(drawer)
    best = best_rank = least = None
    exact = eligible = 0
    for value, prefix in left:
        for suffix in right.get(amount-value, ()):
            use = prefix+suffix
            n = sum(use); exact += 1
            least = n if least is None else min(least, n)
            if cap is not None and n > cap: continue
            eligible += 1
            key = rank(use, policy)
            if best_rank is None or key < best_rank:
                best, best_rank = use, key
    if best is not None: outcome = 'ready'
    elif exact: outcome = 'note-limit'
    elif amount > drawer.balance: outcome = 'short-stock'
    else: outcome = 'no-exact-mix'
    return {'outcome': outcome, 'exact_plans': exact, 'eligible_plans': eligible,
            'minimum_notes': least, 'use': list(best) if best is not None else None,
            'left': [s-n for s,n in zip(drawer.counts,best)] if best is not None else list(drawer.counts)}
