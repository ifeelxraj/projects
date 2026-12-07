"""Independent minute-bitset oracle and replay for the fictional room clinic."""

import hashlib
from itertools import combinations
import json

from .slot_finder_calendar_reader import Booking
from .slot_finder_quorum import options
from .slot_finder_schedule import prepare
from .slot_finder_time_ranges import DAY, Span, minute, clock

DELAYS = (-12, -8, -6, -4, -2, -1, 0, 1, 2, 4, 6, 8, 12)
POLICIES = {'strict': (0, 0, False), 'turnover': (3, 7, False),
            'confirmed': (0, 0, True), 'setup': (8, 2, True)}
PER_SHARD = 64
COUNT = len(DELAYS) * PER_SHARD


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'), allow_nan=False)


def mask(a, b):
    return ((1 << (b-a)) - 1) << a


class Day:
    def __init__(self, spec, delay, policy):
        if delay not in DELAYS or policy not in POLICIES:
            raise ValueError('unknown timing variant or booking policy')
        before, after, ignore = POLICIES[policy]
        self.durations = spec['durations']
        self.anchor, self.step = minute(spec['anchor']), spec['step']
        self.windows = [Span(minute(a), minute(b)) for a, b in spec['windows']]
        self.manual = [Span(minute(a), minute(b)) for a, b in spec['manual']]
        self.entries = []
        for room, a, b, status, move_a, move_b in spec['bookings']:
            self.entries.append(Booking(room, Span(minute(a) + move_a * delay, minute(b) + move_b * delay), status))
        self.plan = prepare(self.windows, self.manual, self.entries, before=before, after=after,
                            ignore_tentative=ignore)
        # Independent of prepare(), blocker padding, interval unions and the production sweep:
        # paint raw work and booking minutes directly; a set bit is an available minute.
        self.work = 0
        for window in self.windows:
            self.work |= mask(window.start, window.end)
        def block(period):
            return mask(max(0, period.start-before), min(DAY, period.end+after))
        common = 0
        for period in self.manual:
            common |= block(period)
        self.free = {b.resource: self.work & ~common for b in self.entries}
        for b in self.entries:
            if b.status == 'busy' or (not ignore and b.status == 'tentative'):
                self.free[b.resource] &= ~block(b.interval)
        self.names = sorted(self.free)
        if len(self.names) < 4:
            raise ValueError('each clinic needs at least four named rooms')
        self.pointwise = {}
        for n in range(1, 5):
            covered = 0
            for group in combinations(self.names, n):
                bits = self.work
                for name in group:
                    bits &= self.free[name]
                covered |= bits
            self.pointwise[n] = covered

    def evaluate(self, duration, required):
        if duration not in self.durations or required not in self.pointwise:
            raise ValueError('unknown duration or quorum')
        actual = [(o.interval.start, o.rooms) for o in options(self.plan, duration, step=self.step,
                                                               anchor=self.anchor, required=required)]
        expected, relays = [], []
        lo, hi = min(w.start for w in self.windows), max(w.end for w in self.windows)
        for start in range(lo + (self.anchor-lo) % self.step, hi-duration+1, self.step):
            span = mask(start, start+duration)
            if self.work & span != span:
                continue
            rooms = tuple(name for name in self.names if self.free[name] & span == span)
            if len(rooms) >= required:
                expected.append((start, rooms))
            elif self.pointwise[required] & span == span:
                relays.append(start)
        if actual != expected:
            raise ValueError('start-range sweep and independent minute evidence disagree')
        first = {'start': actual[0][0], 'rooms': list(actual[0][1])} if actual else None
        scores = {'starts': len(actual), 'first': first, 'relay_only': len(relays),
                  'first_relay': relays[0] if relays else None,
                  'starts_sha256': hashlib.sha256(compact(actual).encode()).hexdigest()}
        return scores, actual

    def witness(self, start, duration):
        """Run-length timeline of changing free-room identities through a false positive."""
        rows = []
        for t in range(start, start+duration):
            names = [n for n in self.names if self.free[n] >> t & 1]
            if rows and rows[-1]['rooms'] == names:
                rows[-1]['until'] = clock(t+1)
            else:
                rows.append({'from': clock(t), 'until': clock(t+1), 'rooms': names})
        return rows


def records(spec):
    if len(set(spec['durations'])) != 4 or len(spec['durations']) != 4:
        raise ValueError('expected four distinct meeting lengths')
    n = 0
    for delay in DELAYS:
        days = {p: Day(spec, delay, p) for p in POLICIES}
        for duration in spec['durations']:
            for policy, day in days.items():
                for needed in range(1, 5):
                    n += 1
                    inputs = {'chapter': spec['code'], 'delay': delay, 'duration': duration,
                              'policy': policy, 'required': needed}
                    scores, _ = day.evaluate(duration, needed)
                    yield {'id': f"{spec['code']}-{n:04}", 'inputs': inputs, 'expected': scores}
