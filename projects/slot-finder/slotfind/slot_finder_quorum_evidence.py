"""Explain one proposed start, including the ones omitted from the results."""

from .slot_finder_time_ranges import DAY, Span, clock
from .slot_finder_quorum_clinic import mask


def explain_start(day, start, duration, required):
    if start + duration > DAY:
        raise ValueError('the meeting would end after 24:00; choose a same-day start')
    request = Span(start, start+duration)
    interval = mask(start, request.end)
    inside = day.work & interval == interval
    on_grid = (start-day.anchor) % day.step == 0
    stable = day.plan.available_resources(request)
    if stable != [name for name in day.names if day.free[name] & interval == interval]:
        raise ValueError('room and minute queries disagree for this request')
    runs = day.witness(start, duration)
    floor = min(len(row['rooms']) for row in runs)
    if not inside:
        status = 'outside-work'
    elif not on_grid:
        status = 'off-grid'
    elif len(stable) >= required:
        status = 'qualifies'
    elif floor >= required:
        status = 'room-relay'
    else:
        status = 'insufficient-rooms'
    return {'start':clock(start), 'end':clock(request.end), 'status':status, 'on_grid':on_grid,
            'inside_work':inside, 'required':required, 'continuous_rooms':stable,
            'minimum_simultaneous_rooms':floor, 'timeline':runs}
