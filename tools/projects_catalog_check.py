#!/usr/bin/env python3
"""Check that projects/ and the root README's project table agree."""

import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
def index_errors(markdown, has_readme, group="projects"):
    """Check one folder group's project links against the named Status column."""
    project_link = re.compile(r"\[[^\]]+\]\((?:\./)?" + re.escape(group)
                              + r"/([^/()\s]+)(?:/(?:README\.md)?)?\)")
    errors = []
    listed = set()
    status_col = None
    for number, line in enumerate(markdown.splitlines(), 1):
        row = line.strip()
        if not row.startswith("|"):
            status_col = None
            continue
        body = row[1:]
        if body.endswith("|"):
            body = body[:-1]
        cells = [part.strip() for part in body.split("|")]
        if cells[0].casefold() == "project":
            headings = [cell.casefold() for cell in cells]
            status_col = headings.index("status") if "status" in headings else None
            continue
        link = project_link.fullmatch(cells[0])
        if not link:
            continue
        name = link.group(1)
        if name in listed:
            errors.append(f"README.md:{number}: duplicate project {name}")
        listed.add(name)
        if name not in has_readme:
            errors.append(f"README.md:{number}: no {group}/{name}/ directory")
        if status_col is None or status_col >= len(cells) or not cells[status_col]:
            errors.append(f"README.md:{number}: missing status for {name}")

    for name in sorted(has_readme):
        if not has_readme[name]:
            errors.append(f"{group}/{name}/ needs a nonempty README.md")
        if name not in listed:
            errors.append(f"{group}/{name}/ is missing from the table")
    return errors


def main():
    markdown = (ROOT / "README.md").read_text(encoding="utf-8")
    shared = {"shared", "tests", "server", "browser-tests", "examples", "node_modules"}
    errors, total = [], 0
    for group in ("projects", "long-distance"):
        has_readme = {}
        for path in (ROOT / group).iterdir():
            if not path.is_dir() or path.name.startswith(".") or (group == "long-distance" and path.name in shared):
                continue
            doc = path / "README.md"
            has_readme[path.name] = doc.is_file() and bool(doc.read_text(encoding="utf-8").strip())
        errors.extend(index_errors(markdown, has_readme, group))
        total += len(has_readme)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"Project index OK ({total} listed).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
