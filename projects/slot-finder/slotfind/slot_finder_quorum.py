"""Chronological meeting starts with a *stable* cohort of available rooms."""

from collections import defaultdict
from dataclasses import dataclass

from .slot_finder_free_time import available_across
from .slot_finder_time_ranges import DAY, Span


@dataclass(frozen=True)
class Option:
    interval: Span
    rooms: tuple


def options(plan, duration, *, required=1, step=15, anchor=0):
    """Sweep ranges of feasible GRID STARTS, not headcounts on the meeting timeline.

    A free block [a,b) permits starts from a through b-duration inclusive.
    Each room enters/leaves the active set on grid points; emit its name only
    when that room is free for the whole meeting. Alternatives may overlap.
    """
    if any(type(v) is not int or not 1 <= v <= DAY for v in (duration, step)):
        raise ValueError("duration and step must be 1–1440 whole minutes")
    if type(anchor) is not int or not 0 <= anchor <= DAY:
        raise ValueError("grid anchor must be a minute in this day")
    if type(required) is not int or required < 1:
        raise ValueError("at least one room is required")
    if required > len(plan.resources):
        return
    blocked = defaultdict(list)
    for blocker in plan.blockers:
        blocked[blocker.resource].append(blocker.interval)
    starts, stops = defaultdict(set), defaultdict(set)
    for name in plan.resources:
        for gap in available_across(plan.windows, blocked[None] + blocked[name]):
            first = gap.start + (anchor - gap.start) % step
            last = gap.end - duration
            if first <= last:
                starts[first].add(name)
                stops[first + ((last - first) // step + 1) * step].add(name)
    active, previous = set(), None
    for boundary in sorted(starts.keys() | stops.keys()):
        if previous is not None and len(active) >= required:
            cohort = tuple(sorted(active))
            for begin in range(previous, boundary, step):
                yield Option(Span(begin, begin + duration), cohort)
        # A room can leave and re-enter at the same grid point across a gap.
        active.difference_update(stops.get(boundary, ()))
        active.update(starts.get(boundary, ()))
        previous = boundary


def rank(choices, *, near=None, pack=False):
    """Rank alternatives or pack one time-ordered track, never reserve/balance rooms."""
    if near is not None and pack:
        raise ValueError("choose proximity or chronological packing, not both")
    if near is not None:
        yield from sorted(choices, key=lambda o: (abs(o.interval.start-near), o.interval.start))
        return
    until = 0
    for option in choices:
        if not pack or option.interval.start >= until:
            yield option
            until = option.interval.end
