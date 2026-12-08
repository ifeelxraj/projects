"""Reconcile two delimited snapshots by named keys and counts, never by row position."""

from collections import Counter, defaultdict
from dataclasses import dataclass
from unicodedata import normalize

from .csv_cleaner_columns import OptionError
from .csv_cleaner_reader import Problem, Table

MODES = ('exact', 'trim', 'fold')
KINDS = ('equal', 'new-key', 'gone-key', 'extra-before', 'extra-after', 'one-for-one', 'unpaired')


def text_rule(mode):
    if mode == 'exact':
        return lambda s: s
    if mode == 'trim':
        return str.strip
    if mode == 'fold':
        return lambda s: normalize('NFC', normalize('NFC', s.strip()).casefold())
    raise OptionError('choose exact, trim or fold')


def index_rows(table, keys, values, key_rule, value_rule, side, require_unique):
    key_ix = [table.header.index(n) for n in keys]
    value_ix = [table.header.index(n) for n in values]
    groups = defaultdict(Counter)
    try:
        for row in table:
            k = tuple(key_rule(row.fields[j]) for j in key_ix)
            if not all(s.strip() for s in k):
                raise row.problem('blank component in comparison key')
            if require_unique and k in groups:
                raise row.problem('duplicate normalized key')
            groups[k][tuple(value_rule(row.fields[j]) for j in value_ix)] += 1
    except Problem as exc:
        raise Problem(f'{side}: {exc.message}', exc.first, exc.last) from exc
    return groups


def residual(counter):
    return [{'values': list(v), 'copies': n} for v, n in sorted(counter.items())]


@dataclass
class Comparison:
    keys: tuple
    values: tuple
    summary: dict
    groups: list

    def report(self, limit=0, kinds=()):
        if type(limit) is not int or limit < 0:
            raise OptionError('detail limit must be nonnegative')
        out = {'keys': list(self.keys), 'values': list(self.values), 'summary': self.summary}
        wanted = set(kinds)
        if wanted and (not limit or not wanted.issubset(KINDS[1:])):
            raise OptionError('choose a differing group kind together with --details')
        if limit:
            changed = [g for g in self.groups if g['kind'] != 'equal']
            if wanted:
                chosen = [g for g in changed if g['kind'] in wanted]
                out['excluded_keys'] = len(changed)-len(chosen)
                changed = chosen
            out['differences'] = changed[:limit]
            out['omitted_keys'] = max(0, len(changed)-limit)
        return out


def _table(stream, delimiter, options, side):
    try:
        return Table(stream, delimiter=delimiter, **options)
    except Problem as exc:
        raise Problem(f'{side}: {exc.message}', exc.first, exc.last) from exc


def reconcile(before, after, *, keys, values=None, key_mode='exact', value_mode='exact',
              before_delimiter=',', after_delimiter=',', trim_header=False, skip_blank=False, require_unique=False):
    options = dict(trim_header=trim_header, skip_blank=skip_blank)
    left = _table(before, before_delimiter, options, 'before')
    right = _table(after, after_delimiter, options, 'after')
    keys = tuple(keys)
    if not keys or len(set(keys)) != len(keys):
        raise OptionError('provide distinct key columns')
    if values is None:
        if set(left.header) != set(right.header):
            raise OptionError('header sets differ: select the comparable value columns explicitly')
        values = tuple(n for n in left.header if n not in keys)
    else:
        values = tuple(values)
    named = keys + values
    if len(set(named)) != len(named) or any(n not in left.header or n not in right.header for n in named):
        raise OptionError('keys and values must be distinct columns present on both sides')
    kr, vr = text_rule(key_mode), text_rule(value_mode)
    a = index_rows(left, keys, values, kr, vr, 'before', require_unique)
    b = index_rows(right, keys, values, kr, vr, 'after', require_unique)
    groups = []
    kinds = dict.fromkeys(KINDS, 0)
    common = removed = added = 0
    for k in sorted(a.keys() | b.keys()):
        old, new = a.get(k, Counter()), b.get(k, Counter())
        minus, plus = old-new, new-old
        shared = sum((old & new).values())
        m, p = sum(minus.values()), sum(plus.values())
        if not old: kind = 'new-key'
        elif not new: kind = 'gone-key'
        elif m == 0 and p == 0: kind = 'equal'
        elif m == 0: kind = 'extra-after'
        elif p == 0: kind = 'extra-before'
        elif m == p == 1: kind = 'one-for-one'
        else: kind = 'unpaired'
        groups.append({'key': list(k), 'kind': kind, 'matched': shared,
                       'before': residual(minus), 'after': residual(plus)})
        kinds[kind] += 1
        common += shared; removed += m; added += p
    summary = {'before_rows': common+removed, 'after_rows': common+added, 'matched_rows': common,
               'before_only': removed, 'after_only': added, 'kinds': kinds, 'equal': not (removed or added)}
    return Comparison(keys, values, summary, groups)
