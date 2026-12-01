"""Evening editions use Delhi time. Git commit timestamps are never adjusted."""

from datetime import timedelta, timezone

# India uses UTC+05:30 year round. No host-local timezone or tzdata install required.
IST = timezone(timedelta(hours=5, minutes=30), "IST")
OPEN_HOUR = 20


def edition_day(instant, *, scheduled):
    """A delayed timer belongs to the most recent 8 PM; previews use the local date."""
    if instant.utcoffset() is None:
        raise ValueError("Expected a timezone-aware instant.")
    local = instant.astimezone(IST)
    if scheduled:
        local -= timedelta(hours=OPEN_HOUR)
    return local.date().isoformat()
