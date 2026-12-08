"""Command surface for read-only snapshot reconciliation; don't display cells by default."""

import json

from .csv_cleaner_columns import OptionError
from .csv_cleaner_file_io import field_limit, input_stream, output_stream
from .csv_cleaner_reconcile import KINDS, MODES, reconcile


def configure(commands, dialects, positive):
    p = commands.add_parser('compare', help='reconcile two snapshots by key and duplicate count')
    p.add_argument('before', help='UTF-8 file or - for stdin')
    p.add_argument('after', help='UTF-8 file or - for stdin, but not both')
    p.add_argument('--key', action='append', required=True, help='named key component; repeat for a composite key')
    p.add_argument('--value', action='append', help='payload column; defaults to all non-key columns')
    for side in ('before','after'):
        p.add_argument('--'+side+'-delimiter', choices=dialects, default='comma')
    for group in ('key','value'):
        p.add_argument('--'+group+'-mode', choices=MODES, default='exact')
    p.add_argument('--require-unique',action='store_true',help='reject duplicate normalized keys on either side')
    p.add_argument('--trim-header', action='store_true')
    p.add_argument('--skip-blank', action='store_true')
    p.add_argument('--field-limit', type=positive, metavar='CHARS')
    p.add_argument('--kind',action='append',default=[],choices=KINDS[1:],help='limit details to these kinds; counts stay global')
    p.add_argument('--details', type=positive, metavar='KEYS', help='include normalized cells for this many differing keys')
    p.add_argument('-o','--output',default='-',help='publish checked JSON to a new file or stdout')
    p.add_argument('--replace',action='store_true',help='allow atomic replacement of a different file')
    p.add_argument('--fail-on-change', action='store_true', help='exit 3 for a valid but unequal comparison')


def compare_command(args, dialects, stdin, stdout):
    if args.kind and not args.details:
        raise OptionError('--kind requires --details')
    if args.before == args.after == '-':
        raise OptionError('stdin can supply only one snapshot')
    with field_limit(args.field_limit), input_stream(args.before, stdin) as left, input_stream(args.after, stdin) as right:
        result = reconcile(left, right, keys=args.key, values=args.value, key_mode=args.key_mode,
                           value_mode=args.value_mode, before_delimiter=dialects[args.before_delimiter],
                           after_delimiter=dialects[args.after_delimiter], trim_header=args.trim_header,
                           skip_blank=args.skip_blank, require_unique=args.require_unique)
    with output_stream(args.output, stdout, replace=args.replace, protected=(args.before,args.after)) as target:
        json.dump(result.report(args.details or 0, args.kind), target, ensure_ascii=False)
        target.write('\n')
    return 3 if args.fail_on_change and not result.summary['equal'] else 0
