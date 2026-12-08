import argparse
from contextlib import nullcontext
from itertools import islice
import sys

from . import slot_finder_allocate_command as allocate_command
from .slot_finder_calendar_reader import CalendarError, SelectionError, bookings
from .slot_finder_schedule import prepare
from .slot_finder_quorum import options as quorum_options, rank as rank_quorum
from .slot_finder_output import write_quorum, write_blocks, write_explanation, write_names, write_summary
from .slot_finder_meeting_slots import candidates, non_overlapping
from .slot_finder_time_ranges import duration_minutes, minute, span


def interval_arg(text):
    try:
        return span(text)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(str(exc)) from exc


def positive_minutes(text):
    value = nonnegative_minutes(text)
    if not 1 <= value <= 1440:
        raise argparse.ArgumentTypeError("expected 1 to 1440 minutes")
    return value


def nonnegative_minutes(text):
    try:
        return duration_minutes(text)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(str(exc)) from exc


def positive_count(text):
    n = int(text)
    if n < 1:
        raise argparse.ArgumentTypeError("room count must be positive")
    return n


def result_limit(text):
    value = int(text)
    if value < 1:
        raise argparse.ArgumentTypeError("the result limit must be positive")
    return min(value, 1440)  # At most one distinct start per minute.


def schedule_options(cmd, formats=("text", "json", "csv")):
    cmd.add_argument("--format", choices=formats, default="text")
    cmd.add_argument("--ignore-tentative", action="store_true", help="let tentative bookings remain available")
    cmd.add_argument("--resource", action="append", default=[], metavar="NAME", help="only include selected resources")
    cmd.add_argument("--calendar", action="append", default=[], metavar="FILE", help="read a local booking CSV")
    cmd.add_argument("--before", type=nonnegative_minutes, default=0, help="setup minutes before each booking")
    cmd.add_argument("--after", type=nonnegative_minutes, default=0, help="cleanup minutes after each booking")
    cmd.add_argument("--window", type=interval_arg, action="append", default=[], metavar="START-END")
    cmd.add_argument("--busy", type=interval_arg, action="append", default=[], metavar="START-END")


def parser():
    root = argparse.ArgumentParser(prog="slot-finder", description="Plan one local day in whole minutes.")
    commands = root.add_subparsers(dest="command", required=True)
    allocate_command.options(commands, interval_arg)
    free = commands.add_parser("free", help="list shared free blocks")
    schedule_options(free)
    free.add_argument("--min", type=positive_minutes, default=1, metavar="MINUTES", help="minimum useful free block")
    slots = commands.add_parser("slots", help="list fixed-length meetings inside free blocks")
    schedule_options(slots)
    slots.add_argument("--duration", type=positive_minutes, required=True, metavar="MINUTES")
    ordering = slots.add_mutually_exclusive_group()
    ordering.add_argument("--non-overlap", action="store_true", help="pack nonoverlapping meetings chronologically")
    ordering.add_argument("--near", type=minute, metavar="HH:MM", help="prefer starts nearest this time")
    slots.add_argument("--limit", type=result_limit, metavar="N", help="emit at most N slots")
    slots.add_argument("--anchor", type=minute, default=0, metavar="HH:MM", help="grid reference time (default midnight)")
    slots.add_argument("--step", type=positive_minutes, default=15, metavar="MINUTES")
    quorum = commands.add_parser("quorum", help="find starts with enough rooms free for the entire meeting")
    schedule_options(quorum)
    quorum.add_argument("--duration", type=positive_minutes, required=True)
    quorum.add_argument("--at-least", type=positive_count, required=True, metavar="ROOMS")
    quorum.add_argument("--step", type=positive_minutes, default=15)
    quorum.add_argument("--anchor", type=minute, default=0, metavar="HH:MM")
    q_order = quorum.add_mutually_exclusive_group()
    q_order.add_argument("--near", type=minute, metavar="HH:MM", help="rank qualifying starts by proximity")
    q_order.add_argument("--non-overlap", action="store_true", help="pack one chronological sequence of meetings")
    quorum.add_argument("--limit", type=result_limit, metavar="N")
    summary = commands.add_parser("summary", help="reconcile working, free and occupied minutes")
    schedule_options(summary)
    summary.add_argument("--duration", type=positive_minutes, help="also report packable meeting capacity")
    summary.add_argument("--step", type=positive_minutes, help="capacity grid spacing (default 15m)")
    summary.add_argument("--anchor", type=minute, help="capacity grid reference (default midnight)")
    explain = commands.add_parser("explain", help="explain why a requested meeting does or does not fit")
    schedule_options(explain, ("text", "json"))
    explain.add_argument("request", type=interval_arg, metavar="START-END")
    rooms = commands.add_parser("rooms", help="list individual resources available for the whole request")
    schedule_options(rooms)
    rooms.add_argument("request", type=interval_arg, metavar="START-END")
    for cmd in (free, slots, rooms, quorum):
        cmd.add_argument("--require-match", action="store_true", help="exit 3 when no results match")
    return root


def main(argv=None, *, stdin=None, stdout=None, stderr=None):
    args = parser().parse_args(argv)
    stdout = sys.stdout if stdout is None else stdout
    stderr = sys.stderr if stderr is None else stderr
    stdin = sys.stdin if stdin is None else stdin
    if args.command == "allocate":
        return allocate_command.run(args, stdin, stdout, stderr)
    if args.calendar.count("-") > 1:
        print("stdin can only be used once", file=stderr)
        return 2
    def entries():
        for path in args.calendar:
            handle = nullcontext(stdin) if path == "-" else open(path, encoding="utf-8-sig", newline="")
            with handle as stream:
                yield from bookings(stream, path)

    try:
        plan = prepare(args.window or [span("09:00-17:00")], args.busy, entries(), names=args.resource,
                       before=args.before, after=args.after, ignore_tentative=args.ignore_tentative)
    except SelectionError as exc:
        print(exc, file=stderr)
        return 2
    except CalendarError as exc:
        print(exc, file=stderr)
        return 1
    except (OSError, UnicodeError) as exc:
        print(f"calendar input: {exc}", file=stderr)
        return 2
    if args.command == "quorum":
        choices = quorum_options(plan, args.duration, required=args.at_least, step=args.step, anchor=args.anchor)
        ordered = rank_quorum(choices, near=args.near, pack=args.non_overlap)
        count = write_quorum(islice(ordered, args.limit), args.format, stdout)
        return 3 if args.require_match and not count else 0
    if args.command == "rooms":
        names = plan.available_resources(args.request)
        write_names(names, args.format, stdout)
        return 3 if args.require_match and not names else 0
    if args.command == "explain":
        write_explanation(plan.explain(args.request), args.format, stdout)
        return 0
    if args.command == "summary":
        stats = plan.summary()
        if args.duration is not None:
            stats["meeting_capacity"] = plan.capacity(args.duration, args.step or 15, args.anchor or 0)
        elif args.step is not None or args.anchor is not None:
            print("a capacity grid requires --duration", file=stderr)
            return 2
        write_summary(stats, args.format, stdout)
        return 0
    gaps = plan.gaps
    if args.command == "free":
        blocks = (g for g in gaps if g.minutes >= args.min)
    else:
        blocks = candidates(gaps, args.duration, args.step, args.anchor)
        if args.near is not None:
            blocks = sorted(blocks, key=lambda block: (abs(block.start - args.near), block.start))
        if args.non_overlap:
            blocks = non_overlapping(blocks)
        if args.limit is not None:
            blocks = islice(blocks, args.limit)
    count = write_blocks(blocks, args.format, stdout)
    return 3 if args.require_match and not count else 0
