"""Print the UTC topic calendar or render sample apps in a NEW directory. Never commit or push."""

import argparse
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from html import escape

from .fieldwork.templates import SITE

from . import author, editions
from .fieldwork.catalog import LABELS, TOPICS, slot


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    calendar = sub.add_parser("calendar")
    calendar.add_argument("--days", type=int, default=11)
    render = sub.add_parser("render")
    render.add_argument("topic", choices=(*editions.FAMILIES, "fieldwork"))
    render.add_argument(
        "destination", type=Path, help="New sample folder (or parent of all ten field labs)"
    )
    render.add_argument("--cards", type=int, default=3)
    for cmd in (calendar, render):
        cmd.add_argument(
            "--start", type=date.fromisoformat, default=datetime.now(timezone.utc).date()
        )
    args = parser.parse_args()
    if args.action == "calendar":
        if not 1 <= args.days <= 366:
            parser.error("Use 1–366 days.")
        for i in range(args.days):
            day = args.start + timedelta(days=i)
            kind = slot(day)
            print(f"{day}  20:00 UTC  {kind:16} {LABELS[kind]}")
        return
    root = args.destination.resolve()
    if root.exists() or not 1 <= args.cards <= 300:
        parser.error("Choose a new output directory and 1–300 cases.")
    links = []
    for kind in TOPICS if args.topic == "fieldwork" else (args.topic,):
        meta, cards = editions.generate(args.start.isoformat(), args.cards, [], family=kind)
        folder = root / kind if args.topic == "fieldwork" else root
        author.render(folder, meta, cards)
        author.checked(folder)
        if args.topic == "fieldwork":
            topic = TOPICS[kind]
            links.append(
                f'<a class="card" href="{kind}/index.html"><span class="tag">{len(links)+1:02} / {escape(topic.label.upper())}</span><h2>{escape(topic.title)}</h2><p>{escape(topic.purpose)}</p><span class="open">Open the lab →</span></a>'
            )
    if links:
        (root / "index.html").write_text(
            (SITE / "catalog.html").read_text().replace("<!-- TOPIC_CARDS -->", "\n".join(links)),
            encoding="utf-8",
        )


if __name__ == "__main__":
    main()
