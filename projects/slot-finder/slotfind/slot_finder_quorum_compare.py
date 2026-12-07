"""Compare two checked booking-policy variants without treating rooms as interchangeable."""

from .slot_finder_time_ranges import clock


def compare(before, after):
    _, left, _, old = before
    _, right, _, new = after
    for key in ('chapter', 'delay', 'duration', 'required'):
        if left['inputs'][key] != right['inputs'][key]:
            raise ValueError('compare booking policies at the same chapter, timing shift, length and quorum')
    a, b = dict(old), dict(new)
    both = a.keys() & b.keys()
    def rows(starts, source):
        return [{'start': clock(t), 'rooms': list(source[t])} for t in sorted(starts)]
    changed = [{'start': clock(t), 'before': list(a[t]), 'after': list(b[t])}
               for t in sorted(both) if a[t] != b[t]]
    return {'before': left['id'], 'after': right['id'], 'policies': [left['inputs']['policy'], right['inputs']['policy']],
            'lost': rows(a.keys() - b.keys(), a), 'gained': rows(b.keys() - a.keys(), b),
            'changed_rooms': changed, 'identical_options': len(both)-len(changed)}
