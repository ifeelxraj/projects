"""Reviewed byline for the owner's studio briefs. No identity is taken from an event payload."""

BOT_NAME = "github-actions[bot]"
BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com"
OWNER = "ifeelxraj"
OWNER_EMAIL = "219891579+ifeelxraj@users.noreply.github.com"
# The already-published bot-only history remains valid and is never relabelled.
FIRST_OWNER_EDITION = "2026-12-03"
NOTE = (
    "Owner-directed edition; the Evening Studio generated and verified this activity automatically."
)


def author_for(day):
    return (OWNER, OWNER_EMAIL) if day >= FIRST_OWNER_EDITION else (BOT_NAME, BOT_EMAIL)


def note_for(day):
    return NOTE if day >= FIRST_OWNER_EDITION else ""


def commit_options(day):
    name, email = author_for(day)
    note = note_for(day)
    return ["--author", f"{name} <{email}>", *(["-m", note] if note else [])]
