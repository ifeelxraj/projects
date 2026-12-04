"""One Delhi clock for preparing an edition and opening its publication window."""

import argparse
from datetime import date, datetime, time, timedelta, timezone
from time import sleep

IST = timezone(timedelta(hours=5, minutes=30), "IST")
OPEN_HOUR = 20
PREP_LEAD = timedelta(minutes=45)


def edition_day(instant, *, scheduled):
    """The most recently opened edition, or the local calendar day for previews."""
    if instant.utcoffset() is None:
        raise ValueError("Expected a timezone-aware instant.")
    local = instant.astimezone(IST)
    if scheduled:
        local -= timedelta(hours=OPEN_HOUR)
    return local.date().isoformat()


def opens(day):
    d = date.fromisoformat(day)
    if d.isoformat() != day:
        raise ValueError("Expected a canonical edition date.")
    return datetime.combine(d, time(OPEN_HOUR), tzinfo=IST)


def upcoming(instant):
    """An early build is possible only inside the bounded 19:15–20:00 IST window."""
    day = edition_day(instant, scheduled=False)
    return day if timedelta(0) < opens(day) - instant <= PREP_LEAD else None


def observation(instant):
    """Read-only incident receipt. Never use the cron label as a publication clock."""
    due = edition_day(instant, scheduled=True)  # Also rejects a naive clock.
    return {
        "observed": instant.astimezone(IST).isoformat(timespec="seconds"),
        "due": due,
        "preparing": upcoming(instant) or "none",
    }


def require_due(day, instant):
    if day != edition_day(instant, scheduled=True):
        raise ValueError("Publication held: this is not the currently due Delhi evening.")


def utcnow():
    return datetime.now(timezone.utc)


def wait_until_due(day, now=utcnow, pause=sleep):
    target = opens(day)
    while True:
        instant = now()
        remaining = target - instant
        if remaining <= timedelta(0):
            require_due(day, instant)
            return
        if remaining > PREP_LEAD:
            raise ValueError("Publication held: edition lies outside the preparation window.")
        print(f"Verified; waiting for {target.isoformat()} to publish.", flush=True)
        pause(remaining.total_seconds())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("wait", "due"))
    parser.add_argument("day")
    args = parser.parse_args()
    try:
        if args.action == "wait":
            wait_until_due(args.day)
        else:
            require_due(args.day, utcnow())
    except ValueError as err:
        parser.exit(1, f"{err}\n")
