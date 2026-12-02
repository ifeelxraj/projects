"""Render portable projects and turn complete, checked activities into original commits."""

import json
from pathlib import Path
import shutil
import subprocess
import tempfile

from .attribution import commit_options
from .editions import HERE, compact, compile_js, generate, identity
from .fieldwork import templates as field_templates
from .fieldwork.catalog import LABELS as KINDS, TOPICS

SHELF = Path("nightly")
TEMPLATE = ("index.html", "studio.css", "play.js", "check.cjs")
HEADER = "'use strict';\nglobalThis.NightCards = [];\n"


def row(meta):
    return f"| [{meta['day']}]({meta['day']}/) | {meta['name']} | {KINDS[meta['kind']]} |"


def history(root):
    archive = root / SHELF
    index = (archive / "README.md").read_text(encoding="utf-8")
    rows = index.splitlines()
    editions, seen = [], set()
    for path in sorted(archive.iterdir()):
        if path.name == "README.md":
            continue
        meta = json.loads((path / "edition.json").read_text(encoding="utf-8"))
        if path.name != meta["day"] or meta["fingerprint"] != identity(meta["kind"], meta["rules"]):
            raise ValueError(f"Invalid archived rule system: {path.name}")
        if meta["fingerprint"] in seen or row(meta) not in rows:
            raise ValueError(f"Duplicate or unindexed project: {path.name}")
        seen.add(meta["fingerprint"])
        editions.append(meta)
    if [r for r in rows if r.startswith("| [")] != [row(m) for m in reversed(editions)]:
        raise ValueError("Archive rows must list exactly the projects present, newest first.")
    return editions


def update_shelf(root, prior, new):
    catalog = root / SHELF / "README.md"
    header = catalog.read_text(encoding="utf-8").split("| --- | --- | --- |\n")
    if len(header) != 2:
        raise ValueError("Expected one evening shelf table.")
    records = sorted([*prior, new], key=lambda x: x["day"], reverse=True)
    catalog.write_text(
        header[0] + "| --- | --- | --- |\n" + "\n".join(map(row, records)) + "\n", encoding="utf-8"
    )


def card_line(card):
    return "NightCards.push(" + compact(card) + ");\n"


def render(folder, meta, cards):
    folder.mkdir(parents=True, exist_ok=False)
    if meta["kind"] in TOPICS:
        field_templates.render(folder, meta, HERE / "site/studio.css")
    else:
        for name in TEMPLATE:
            shutil.copyfile(HERE / "site" / name, folder / name)
    (folder / "edition.json").write_text(
        json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (folder / "rules.js").write_text(compile_js(meta), encoding="utf-8")
    (folder / "cards.js").write_text(HEADER + "".join(map(card_line, cards)), encoding="utf-8")
    if meta["kind"] in TOPICS:
        (folder / "README.md").write_text(field_templates.guide(meta), encoding="utf-8")
        return
    rules = (
        "Use the calculator with your own whole-number inputs. For a challenge, read the two output clues, "
        "then pick quantities that meet both."
        if meta["kind"] in ("planner", "agenda")
        else (
            "Take turns toggling groups of lamps. Match the target pattern with this board’s own switch wiring."
            if meta["kind"] == "lantern"
            else "Use the four pass/swap moves to restore the seven keepsakes to alphabetical order."
        )
    )
    (folder / "README.md").write_text(
        f"""# {meta['name']}

{meta['purpose']}

**{KINDS[meta['kind']]} · {meta['day']} IST.** Open `index.html` directly in a browser. You can also serve this folder on any static HTTPS host. {rules}

For a two-person call, each partner opens the same edition and numbered activity. The `#card-N` fragment selects a card on a hosted copy; it contains no private answers. Discuss moves aloud. There is no account, live synchronization, analytics or saved personal data. Reloading resets the board.

## Where to start reading

- `edition.json` is this project's rulebook; `rules.js` is the executable implementation compiled for it.
- `cards.js` holds the actual challenges and their checked solution keys. This is a cooperative activity, not a secure exam.
- `play.js`, `studio.css` and `index.html` are the standalone interface. No network libraries, model or server are needed to play.
- Run **`node check.cjs`** here (Node 22+) to independently replay every solution against the compiled project. Planner cards must have exactly one valid plan; board puzzles must have certified shortest solutions.
""",
        encoding="utf-8",
    )


def checked(folder):
    subprocess.run(["node", str(folder / "check.cjs")], cwd=folder, check=True)


def subject(meta, card, first):
    if meta["kind"] in TOPICS:
        if first:
            return f"feat(studio): open {meta['name']} with its first checked case"
        return f"feat({meta['kind']}): add the {card['title']} case and its evidence checks"
    if first:
        return f"feat(studio): open {meta['name']} with its first playable activity"
    kind = meta["kind"]
    if kind in ("planner", "agenda"):
        outcome = f"a two-clue {meta['name']} challenge"
    else:
        outcome = f"a {len(card['answer'])}-move {KINDS[kind].lower()} challenge"
    return f"feat({kind}): add {card['title']}, {outcome}"


def author(root, day, count, git):
    """Called in a disposable checkout. No network, backdating, force or ref publication."""
    prior = history(root)
    meta, cards = generate(day, count, prior)
    with tempfile.TemporaryDirectory() as tmp:
        proof = Path(tmp) / day
        render(proof, meta, cards)
        checked(proof)  # Every activity must pass in the actual emitted JS *before* any commit.
        folder = root / SHELF / day
        shutil.copytree(proof, folder)
        pack = folder / "cards.js"
        lines = (
            (proof / "cards.js")
            .read_text(encoding="utf-8")
            .removeprefix(HEADER)
            .splitlines(keepends=True)
        )
        if lines != list(map(card_line, cards)):
            raise ValueError("Rendered cards do not match the checked activities.")
        update_shelf(root, prior, meta)
        for i, (card, line) in enumerate(zip(cards, lines)):
            if i == 0:
                pack.write_text(HEADER + line, encoding="utf-8")
                paths = (str(SHELF / day), str(SHELF / "README.md"))
                checked(folder)  # Even the first commit is a usable, indexed project.
            else:
                with pack.open("a", encoding="utf-8") as stream:
                    stream.write(line)
                paths = (str(SHELF / day / "cards.js"),)
            git("add", "--", *paths, cwd=root)
            git("diff", "--cached", "--check", cwd=root)
            git(
                "commit",
                "--quiet",
                "--no-gpg-sign",
                "-m",
                subject(meta, card, i == 0),
                *commit_options(day),
                cwd=root,
            )
        if any((folder / f.name).read_bytes() != f.read_bytes() for f in proof.iterdir()):
            raise ValueError("Authored tree differs from the tested standalone app.")
    return meta
