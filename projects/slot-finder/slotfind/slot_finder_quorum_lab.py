"""Read-only quorum clinic: check the shelf, inspect a case, or export its real CLI inputs."""

import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import shlex
import sys

from .slot_finder_quorum_clinic import COUNT, DELAYS, PER_SHARD, POLICIES, Day, compact, records, validate_spec
from .slot_finder_quorum_compare import compare
from .slot_finder_quorum_sheet import sheet
from .slot_finder_quorum_evidence import explain_start
from .slot_finder_time_ranges import clock, minute

SHELF = Path(__file__).resolve().parents[1] / 'examples' / 'quorum'
SPEC = 'slot-finder-quorum-chapter.json'


def shard(index):
    return f'slot_finder_quorum_{index:03}.jsonl'


def catalog(root):
    found = {}
    for p in sorted(root.glob('*/'+SPEC)):
        s = json.loads(p.read_text(encoding='utf-8'))
        validate_spec(s)
        code = s['code']
        if not re.fullmatch(r'Q[0-9]{2}', code) or code in found or p.parent.name != code.lower()+'-'+s['slug']:
            raise ValueError('invalid chapter identity at '+str(p))
        found[code] = (p.parent, s)
    return found


def check_chapter(folder, spec):
    digest, lines, files = hashlib.sha256(), [], []
    for n, case in enumerate(records(spec), 1):
        lines.append(compact(case)+'\n')
        if n % PER_SHARD == 0:
            name = shard(n//PER_SHARD)
            raw = ''.join(lines).encode()
            if (folder/name).read_bytes() != raw:
                raise ValueError('reference bytes differ: '+str(folder/name))
            files.append(name)
            digest.update(name.encode()+b'\0'+raw)
            lines = []
    if lines or len(files)*PER_SHARD != COUNT or sorted(p.name for p in folder.glob('*.jsonl')) != files:
        raise ValueError('incomplete or unexpected chapter material: '+str(folder))
    return {'chapter': spec['code'], 'title': spec['title'], 'cases': COUNT, 'shards': len(files),
            'sha256': digest.hexdigest()}


def locate(books, ident):
    match = re.fullmatch(r'(Q[0-9]{2})-([0-9]{4})', ident)
    if not match or match[1] not in books or not 1 <= int(match[2]) <= COUNT:
        raise ValueError('unknown clinic ID; use list to see published chapters')
    folder, spec = books[match[1]]
    k = int(match[2])-1
    case = json.loads((folder/shard(k//PER_SHARD+1)).read_text(encoding='utf-8').splitlines()[k%PER_SHARD])
    i = case['inputs']
    expected_inputs = {'chapter': match[1], 'delay': DELAYS[k//64], 'duration': spec['durations'][k%64//16],
                       'policy': list(POLICIES)[k%16//4], 'required': k%4+1}
    if case.get('id') != ident or i != expected_inputs:
        raise ValueError('case identity or inputs do not match its coordinate')
    day = Day(spec, i['delay'], i['policy'])
    result, starts = day.evaluate(i['duration'], i['required'])
    if result != case['expected']:
        raise ValueError('stored case failed replay: '+ident)
    return spec, case, day, starts


def cli_args(spec, case, day):
    i = case['inputs']
    before, after, ignore = POLICIES[i['policy']]
    a = ['quorum', '--calendar', '-', '--duration', str(i['duration']), '--at-least', str(i['required']),
         '--step', str(day.step), '--anchor', spec['anchor'], '--before', str(before), '--after', str(after)]
    for w in day.windows:
        a += ['--window', str(w)]
    for w in day.manual:
        a += ['--busy', str(w)]
    if ignore:
        a += ['--ignore-tentative']
    return a+['--format', 'json']


def main(argv=None, *, root=SHELF, out=None):
    out = sys.stdout if out is None else out
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(required=True, dest='cmd')
    subs.add_parser('list')
    subs.add_parser('check').add_argument('chapter', nargs='?')
    why = subs.add_parser('at', help='explain why a specific start qualifies or is omitted')
    why.add_argument('id')
    why.add_argument('time', metavar='HH:MM')
    pairing = subs.add_parser('compare', help='compare two policies at the same experiment coordinate')
    pairing.add_argument('before')
    pairing.add_argument('after')
    for verb in ('show', 'calendar', 'sheet'):
        subs.add_parser(verb).add_argument('id')
    args = parser.parse_args(argv)
    try:
        books = catalog(root)
        if args.cmd == 'list':
            for code, (_, s) in books.items():
                print(f"{code} · {s['title']} · {COUNT} cases", file=out)
            return 0
        if args.cmd == 'at':
            _, c, day, _ = locate(books, args.id)
            result = explain_start(day, minute(args.time), c['inputs']['duration'], c['inputs']['required'])
        elif args.cmd == 'compare':
            result = compare(locate(books, args.before), locate(books, args.after))
        elif args.cmd == 'check':
            keys = [args.chapter] if args.chapter else books
            result = [check_chapter(*books[k]) for k in keys]
        else:
            spec, c, day, starts = locate(books, args.id)
            if args.cmd == 'sheet':
                out.write(sheet(spec, c, day, starts))
                return 0
            if args.cmd == 'calendar':
                writer = csv.writer(out, lineterminator='\n')
                writer.writerow(['resource','start','end','status'])
                for e in day.entries:
                    writer.writerow((e.resource, clock(e.interval.start), clock(e.interval.end), e.status))
                return 0
            first = c['expected']['first_relay']
            result = {**c, 'title': spec['title'], 'question': spec['question'], 'delay_changes': spec['pivot'],
                      'cli': shlex.join(['./slot-finder']+cli_args(spec,c,day)),
                      'choices': [{'start':clock(t),'end':clock(t+c['inputs']['duration']),'rooms':r} for t,r in starts],
                      'relay_timeline': [] if first is None else day.witness(first, c['inputs']['duration'])}
        print(json.dumps(result, ensure_ascii=False, indent=2), file=out)
    except (ValueError, KeyError, OSError, IndexError, TypeError) as exc:
        print('Clinic not verified: '+str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
