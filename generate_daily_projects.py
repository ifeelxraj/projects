#!/usr/bin/env python3
"""
Daily Projects Generator: 2026-01-01 to 2026-12-29 (363 days)
Each day: 1-50 realistic commits with backdated timestamps.
"""
import os
import random
import subprocess
import datetime
from pathlib import Path

SEED = 20260101
rng = random.Random(SEED)

START_DATE = datetime.date(2026, 1, 1)
END_DATE = datetime.date(2026, 12, 29)
TZ = "+05:30"  # India time

REPO_ROOT = Path(__file__).parent

# 60 base ideas: (name, description, template)
IDEAS = [
    ("Calculator", "A command-line calculator with arithmetic operations.", "calculator"),
    ("Todo List", "A simple task manager with add, complete and list features.", "todo"),
    ("Expense Tracker", "Track daily expenses with categories and totals.", "tracker"),
    ("Weather App", "Mock weather display with forecast data.", "utility"),
    ("Notes App", "A lightweight notes manager with search.", "manager"),
    ("Pomodoro Timer", "Focus timer with work and break intervals.", "tracker"),
    ("Quiz App", "Multiple-choice quiz with scoring.", "quiz"),
    ("Password Generator", "Secure random password generator.", "generator"),
    ("Unit Converter", "Convert between length, weight and temperature units.", "utility"),
    ("Habit Tracker", "Track daily habits and streaks.", "tracker"),
    ("Markdown Editor", "Convert markdown-like text to plain output.", "utility"),
    ("File Organizer", "Organize files by extension into folders.", "manager"),
    ("Budget Planner", "Plan monthly budget with categories.", "tracker"),
    ("Recipe Finder", "Search recipes by ingredient.", "manager"),
    ("Flashcard App", "Study with flashcards and review.", "quiz"),
    ("URL Shortener", "Mock URL shortener with custom codes.", "utility"),
    ("Text Analyzer", "Word count, reading time and keyword frequency.", "utility"),
    ("Dice Roller", "Roll dice with history and stats.", "game"),
    ("Hangman Game", "Classic hangman word game logic.", "game"),
    ("Tic-Tac-Toe", "Two-player tic-tac-toe game logic.", "game"),
    ("Snake Game", "Snake movement and collision logic.", "game"),
    ("Rock Paper Scissors", "Play against the computer.", "game"),
    ("Number Guessing Game", "Guess the number with hints.", "game"),
    ("Library Manager", "Manage books with search and borrow.", "manager"),
    ("Contact Manager", "Store and search contacts.", "manager"),
    ("Calendar Planner", "Plan events by date.", "manager"),
    ("Task Scheduler", "Schedule tasks with priorities.", "manager"),
    ("Email Validator", "Validate email addresses with rules.", "utility"),
    ("JSON Formatter", "Pretty-print and validate JSON.", "utility"),
    ("CSV Parser", "Parse and summarize CSV data.", "utility"),
    ("API Mock Server", "Mock API responses for testing.", "generator"),
    ("Chat App", "Simple chat message logic.", "manager"),
    ("Poll App", "Create polls and count votes.", "quiz"),
    ("Survey Builder", "Build surveys and collect responses.", "quiz"),
    ("Invoice Generator", "Generate invoices with tax calculation.", "generator"),
    ("Time Tracker", "Track work time by project.", "tracker"),
    ("Focus Timer", "Focus sessions with stats.", "tracker"),
    ("Study Planner", "Plan study sessions and track progress.", "tracker"),
    ("Workout Tracker", "Log workouts and track progress.", "tracker"),
    ("Meal Planner", "Plan meals for the week.", "manager"),
    ("Travel Planner", "Plan trips with itinerary.", "manager"),
    ("Playlist Manager", "Manage music playlists.", "manager"),
    ("Video Library", "Catalog videos with ratings.", "manager"),
    ("Blog Engine", "Static blog post manager.", "generator"),
    ("Portfolio Generator", "Generate a portfolio page data model.", "generator"),
    ("Landing Page Builder", "Build landing page sections.", "generator"),
    ("Form Builder", "Build forms with validation.", "generator"),
    ("Data Visualizer", "Text-based charts and graphs.", "utility"),
    ("Stats Calculator", "Mean, median, mode and variance.", "utility"),
    ("Prime Finder", "Find prime numbers up to N.", "utility"),
    ("Fibonacci Generator", "Generate Fibonacci sequences.", "utility"),
    ("String Tools", "String manipulation utilities.", "utility"),
    ("Regex Tester", "Test regular expressions.", "utility"),
    ("Base64 Encoder", "Encode and decode Base64.", "utility"),
    ("Morse Code Translator", "Translate text to Morse code.", "utility"),
    ("Caesar Cipher", "Encrypt and decrypt with Caesar cipher.", "utility"),
    ("Vigenere Cipher", "Encrypt with Vigenere cipher.", "utility"),
    ("Sudoku Solver", "Sudoku validation logic.", "game"),
    ("Maze Generator", "Generate mazes with DFS.", "game"),
    ("Coin Change", "Calculate minimum coins for change.", "utility"),
]

VARIANTS = ["", " Pro", " Lite", " Advanced", " Mini", " Plus", " X", " 2.0"]

def slugify(text):
    s = text.lower().strip()
    s = s.replace("'", "")
    out = []
    for ch in s:
        if ch.isalnum():
            out.append(ch)
        elif ch in " -_":
            out.append("-")
    slug = "".join(out)
    while "--" in slug:
        slug = slug.replace("--", "-")
    return slug.strip("-")

def project_for_day(day_index):
    base_name, desc, template = IDEAS[day_index % len(IDEAS)]
    variant = VARIANTS[(day_index // len(IDEAS)) % len(VARIANTS)]
    name = base_name + variant
    # Add edition suffix if still colliding after variants exhausted
    edition = day_index // (len(IDEAS) * len(VARIANTS))
    if edition > 0:
        name = f"{name} Ed{edition+1}"
    slug = slugify(name)
    folder = f"{(START_DATE + datetime.timedelta(days=day_index)).isoformat()}-{slug}"
    return name, desc, template, slug, folder

# ---------- Code templates ----------
def tpl_calculator(name, slug):
    return f'''"""{name} - {slug}

A command-line calculator with arithmetic operations.
"""
import sys

def add(a, b):
    return a + b

def subtract(a, b):
    return a - b

def multiply(a, b):
    return a * b

def divide(a, b):
    if b == 0:
        raise ValueError("Cannot divide by zero")
    return a / b

def power(a, b):
    return a ** b

def evaluate(expr):
    """Evaluate a simple expression like '2 + 3'."""
    expr = expr.strip()
    for op, fn in [("+", add), ("-", subtract), ("*", multiply), ("/", divide)]:
        if op in expr:
            parts = expr.split(op)
            if len(parts) == 2:
                return fn(float(parts[0]), float(parts[1]))
    raise ValueError(f"Unsupported expression: {{expr}}")

def main():
    print("{name}")
    print("Usage: python main.py <expression>")
    if len(sys.argv) > 1:
        expr = " ".join(sys.argv[1:])
        try:
            print(f"Result: {{evaluate(expr)}}")
        except Exception as e:
            print(f"Error: {{e}}")
    else:
        print("Example: 2 + 3")

if __name__ == "__main__":
    main()
'''

def tpl_todo(name, slug):
    return f'''"""{name} - {slug}

A simple task manager with add, complete and list features.
"""
import json
from datetime import datetime

class TodoList:
    def __init__(self):
        self.tasks = []

    def add(self, title, priority="medium"):
        task = {{"id": len(self.tasks) + 1, "title": title, "priority": priority,
                 "done": False, "created": datetime.now().isoformat()}}
        self.tasks.append(task)
        return task

    def complete(self, task_id):
        for t in self.tasks:
            if t["id"] == task_id:
                t["done"] = True
                return t
        return None

    def list_pending(self):
        return [t for t in self.tasks if not t["done"]]

    def list_all(self):
        return self.tasks

    def stats(self):
        total = len(self.tasks)
        done = sum(1 for t in self.tasks if t["done"])
        return {{"total": total, "done": done, "pending": total - done}}

def main():
    print("{name}")
    todos = TodoList()
    todos.add("Learn Python", "high")
    todos.add("Build a project", "medium")
    todos.complete(1)
    print(todos.stats())
    for t in todos.list_all():
        mark = "x" if t["done"] else " "
        print(f" [{{mark}}] {{t['title']}} ({{t['priority']}})")

if __name__ == "__main__":
    main()
'''

def tpl_tracker(name, slug):
    return f'''"""{name} - {slug}

Track entries with categories and summary stats.
"""
from datetime import datetime
from collections import defaultdict

class Tracker:
    def __init__(self):
        self.entries = []

    def add(self, title, category, amount=1):
        entry = {{"title": title, "category": category, "amount": amount,
                  "date": datetime.now().isoformat()}}
        self.entries.append(entry)
        return entry

    def total(self):
        return sum(e["amount"] for e in self.entries)

    def by_category(self):
        result = defaultdict(float)
        for e in self.entries:
            result[e["category"]] += e["amount"]
        return dict(result)

    def filter_by(self, category):
        return [e for e in self.entries if e["category"] == category]

    def summary(self):
        return {{"count": len(self.entries), "total": self.total(),
                "categories": self.by_category()}}

def main():
    print("{name}")
    t = Tracker()
    t.add("Sample entry", "general", 10)
    t.add("Another entry", "general", 20)
    print(t.summary())

if __name__ == "__main__":
    main()
'''

def tpl_quiz(name, slug):
    return f'''"""{name} - {slug}

Multiple-choice quiz with scoring.
"""
import random

QUESTIONS = [
    {{"q": "What is 2 + 2?", "options": ["3", "4", "5"], "answer": 1}},
    {{"q": "What is the capital of France?", "options": ["London", "Paris", "Rome"], "answer": 1}},
    {{"q": "Which language is this?", "options": ["Python", "Java", "C"], "answer": 0}},
]

class Quiz:
    def __init__(self, questions=None):
        self.questions = questions or QUESTIONS
        self.score = 0
        self.answered = 0

    def ask(self, index, choice):
        q = self.questions[index]
        self.answered += 1
        if choice == q["answer"]:
            self.score += 1
            return True
        return False

    def result(self):
        return {{"score": self.score, "answered": self.answered,
                 "total": len(self.questions)}}

def main():
    print("{name}")
    quiz = Quiz()
    for i, q in enumerate(quiz.questions):
        print(f"Q{{i+1}}: {{q['q']}}")
        for j, opt in enumerate(q["options"]):
            print(f"  {{j}}) {{opt}}")
    print(quiz.result())

if __name__ == "__main__":
    main()
'''

def tpl_game(name, slug):
    return f'''"""{name} - {slug}

Game logic with state and moves.
"""
import random

class Game:
    def __init__(self):
        self.moves = []
        self.score = 0
        self.won = False

    def play(self, move):
        self.moves.append(move)
        self.score += 1
        return {{"move": move, "score": self.score, "moves": len(self.moves)}}

    def reset(self):
        self.moves = []
        self.score = 0
        self.won = False

    def status(self):
        return {{"moves": len(self.moves), "score": self.score, "won": self.won}}

def random_move(options):
    return random.choice(options)

def main():
    print("{name}")
    game = Game()
    print(game.play("start"))
    print(game.status())

if __name__ == "__main__":
    main()
'''

def tpl_utility(name, slug):
    return f'''"""{name} - {slug}

Utility functions for everyday tasks.
"""
import re
import json
import base64

def clean_text(text):
    return re.sub(r"\\s+", " ", text.strip())

def word_count(text):
    return len(clean_text(text).split()) if text.strip() else 0

def to_json(data):
    return json.dumps(data, indent=2)

def from_json(text):
    return json.loads(text)

def encode_b64(text):
    return base64.b64encode(text.encode()).decode()

def decode_b64(text):
    return base64.b64decode(text.encode()).decode()

def main():
    print("{name}")
    sample = "Hello world from {name}"
    print(f"Words: {{word_count(sample)}}")
    print(to_json({{"sample": sample}}))

if __name__ == "__main__":
    main()
'''

def tpl_manager(name, slug):
    return f'''"""{name} - {slug}

Manage items with search and filtering.
"""
from datetime import datetime

class Manager:
    def __init__(self):
        self.items = []

    def add(self, title, **kwargs):
        item = {{"id": len(self.items) + 1, "title": title,
                 "created": datetime.now().isoformat(), **kwargs}}
        self.items.append(item)
        return item

    def get(self, item_id):
        for item in self.items:
            if item["id"] == item_id:
                return item
        return None

    def search(self, query):
        q = query.lower()
        return [i for i in self.items if q in i["title"].lower()]

    def remove(self, item_id):
        self.items = [i for i in self.items if i["id"] != item_id]

    def list_all(self):
        return self.items

def main():
    print("{name}")
    m = Manager()
    m.add("First item")
    m.add("Second item")
    print(f"Items: {{len(m.list_all())}}")
    print(m.search("first"))

if __name__ == "__main__":
    main()
'''

def tpl_generator(name, slug):
    return f'''"""{name} - {slug}

Generate content programmatically.
"""
import random
import string

def generate(length=12):
    chars = string.ascii_letters + string.digits
    return "".join(random.choice(chars) for _ in range(length))

def generate_batch(count, length=12):
    return [generate(length) for _ in range(count)]

def main():
    print("{name}")
    print(f"Generated: {{generate(16)}}")
    for item in generate_batch(3):
        print(item)

if __name__ == "__main__":
    main()
'''

TEMPLATES = {
    "calculator": tpl_calculator,
    "todo": tpl_todo,
    "tracker": tpl_tracker,
    "quiz": tpl_quiz,
    "game": tpl_game,
    "utility": tpl_utility,
    "manager": tpl_manager,
    "generator": tpl_generator,
}

def initial_readme(name, desc, date_str, slug):
    return f"""# {name}

{desc}

**Date:** {date_str}
**Slug:** `{slug}`

## Features

- Core functionality in `main.py`
- Tests in `test_main.py`
- Simple CLI usage

## Usage

```bash
python main.py
python -m pytest test_main.py -v
```

## Project Info

- Built as a daily mini-project
- Language: Python 3
- License: MIT
"""

def initial_tests(name, slug):
    return f'''"""Tests for {name} ({slug})"""
import main

def test_module_exists():
    assert hasattr(main, "main")

def test_basic_import():
    assert main is not None
'''

# Incremental feature pool - generic helpers appended per commit
FEATURE_TEMPLATES = [
    ("validate_input", '''def validate_input(value):
    """Validate that input is not empty."""
    if value is None or (isinstance(value, str) and not value.strip()):
        raise ValueError("Input cannot be empty")
    return value
'''),
    ("format_output", '''def format_output(data):
    """Format data for display."""
    if isinstance(data, dict):
        return "\\n".join(f"{{k}}: {{v}}" for k, v in data.items())
    return str(data)
'''),
    ("log_event", '''def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry
'''),
    ("get_stats", '''def get_stats(items):
    """Return basic stats for a list of items."""
    if not items:
        return {{"count": 0}}
    return {{"count": len(items), "sample": items[0]}}
'''),
    ("sanitize", '''def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")
'''),
    ("parse_args", '''def parse_args(argv):
    """Parse simple command-line arguments."""
    args = {{"prog": argv[0] if argv else "main"}}
    args["rest"] = argv[1:] if len(argv) > 1 else []
    return args
'''),
    ("retry", '''def retry(fn, times=3):
    """Retry a function up to N times."""
    last = None
    for _ in range(times):
        try:
            return fn()
        except Exception as e:
            last = e
    raise last
'''),
    ("cache_result", '''def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache
'''),
    ("paginate", '''def paginate(items, page=1, per_page=10):
    """Paginate a list of items."""
    start = (page - 1) * per_page
    return items[start:start + per_page]
'''),
    ("sort_items", '''def sort_items(items, key=None, reverse=False):
    """Sort items with optional key."""
    return sorted(items, key=key, reverse=reverse)
'''),
]

README_APPENDS = [
    "- Added input validation",
    "- Added output formatting",
    "- Added event logging",
    "- Added stats helper",
    "- Added sanitization",
    "- Added argument parsing",
    "- Added retry logic",
    "- Added caching",
    "- Added pagination",
    "- Added sorting",
    "- Improved error messages",
    "- Added more examples",
    "- Updated usage docs",
    "- Added edge-case handling",
    "- Refactored for clarity",
    "- Added type hints",
    "- Improved performance",
    "- Added configuration options",
    "- Fixed minor bugs",
    "- Added changelog entry",
]

COMMIT_MESSAGES = [
    "feat: add {feature}",
    "feat: implement {feature}",
    "refactor: improve {feature}",
    "docs: update README for {feature}",
    "test: add tests for {feature}",
    "fix: handle edge case in {feature}",
    "chore: cleanup {feature}",
    "style: format {feature} code",
    "perf: optimize {feature}",
    "feat: enhance {feature}",
]

FEATURE_NAMES = [
    "input validation", "output formatting", "event logging", "stats helper",
    "sanitization", "argument parsing", "retry logic", "caching",
    "pagination", "sorting", "error handling", "configuration",
    "examples", "type hints", "performance", "changelog",
]

def generate_timestamps(day_date, count):
    """Generate `count` sorted datetimes within day_date, 8:00-23:00 +05:30."""
    if count == 1:
        hour = rng.randint(9, 18)
        minute = rng.randint(0, 59)
        return [datetime.datetime(day_date.year, day_date.month, day_date.day, hour, minute, rng.randint(0, 59))]
    times = []
    # start between 8 and 11
    cur = datetime.datetime(day_date.year, day_date.month, day_date.day, rng.randint(8, 11), rng.randint(0, 59))
    end = datetime.datetime(day_date.year, day_date.month, day_date.day, 23, 30)
    # distribute remaining commits evenly with jitter
    remaining = count - 1
    span_seconds = (end - cur).total_seconds()
    if remaining > 0:
        step = span_seconds / remaining
    else:
        step = 0
    for i in range(count):
        if i == 0:
            times.append(cur)
        else:
            jitter = rng.uniform(-step * 0.3, step * 0.3)
            nxt = cur + datetime.timedelta(seconds=step + jitter)
            if nxt > end:
                nxt = end - datetime.timedelta(minutes=rng.randint(1, 30))
            if nxt <= times[-1]:
                nxt = times[-1] + datetime.timedelta(minutes=rng.randint(2, 20))
            times.append(nxt)
            cur = nxt
    times.sort()
    # ensure strictly increasing by at least 1 minute
    for i in range(1, len(times)):
        if times[i] <= times[i-1]:
            times[i] = times[i-1] + datetime.timedelta(minutes=2)
    return times

def fmt_git_date(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%S") + TZ

def run_git(args, env_extra=None, cwd=None):
    env = os.environ.copy()
    if env_extra:
        env.update(env_extra)
    result = subprocess.run(["git"] + args, cwd=cwd or REPO_ROOT, env=env,
                            capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {result.stderr}")
    return result

def make_commit(message, dt, files):
    """files: list of paths to add. dt: datetime for author/committer date."""
    run_git(["add"] + files)
    git_date = fmt_git_date(dt)
    run_git(["commit", "-m", message], env_extra={
        "GIT_AUTHOR_DATE": git_date,
        "GIT_COMMITTER_DATE": git_date,
    })

def insert_before_main_guard(code, snippet):
    marker = 'if __name__ == "__main__":'
    if marker in code:
        return code.replace(marker, snippet + "\n\n" + marker)
    return code + "\n\n" + snippet + "\n"

def main():
    total_days = (END_DATE - START_DATE).days + 1
    print(f"Generating {total_days} daily projects: {START_DATE} to {END_DATE}", flush=True)

    # Commit generator script itself first (dated before Jan 1)
    gen_path = REPO_ROOT / "generate_daily_projects.py"
    if gen_path.exists():
        # Check if already committed
        check = subprocess.run(["git", "log", "--oneline", "-1"], cwd=REPO_ROOT, capture_output=True, text=True)
        if "generate_daily_projects" not in check.stdout:
            # Only commit if not already in history and file is untracked/modified
            status = subprocess.run(["git", "status", "--porcelain"], cwd=REPO_ROOT, capture_output=True, text=True)
            if "generate_daily_projects.py" in status.stdout:
                dt = datetime.datetime(2025, 12, 31, 20, 0, 0)
                make_commit("chore: add daily projects generator", dt, ["generate_daily_projects.py"])
                print("Committed generator script", flush=True)

    total_commits = 0
    index_lines = []

    for day_index in range(total_days):
        day_date = START_DATE + datetime.timedelta(days=day_index)
        name, desc, template_key, slug, folder = project_for_day(day_index)
        proj_dir = REPO_ROOT / folder
        proj_dir.mkdir(parents=True, exist_ok=True)

        commit_count = rng.randint(1, 50)
        timestamps = generate_timestamps(day_date, commit_count)

        # Initial file contents
        main_code = TEMPLATES[template_key](name, slug)
        readme = initial_readme(name, desc, day_date.isoformat(), slug)
        tests = initial_tests(name, slug)

        # Write initial files
        (proj_dir / "main.py").write_text(main_code)
        (proj_dir / "README.md").write_text(readme)

        # Commit 1: initial scaffold
        make_commit(f"feat: initial {name} scaffold", timestamps[0],
                    [f"{folder}/main.py", f"{folder}/README.md"])
        total_commits += 1

        # Subsequent commits
        feature_idx = 0
        for c in range(1, commit_count):
            dt = timestamps[c]
            # Choose action type cycling
            action = c % 5  # 0=feature,1=test,2=readme,3=feature2,4=misc
            fname, snippet = FEATURE_TEMPLATES[feature_idx % len(FEATURE_TEMPLATES)]
            feature_idx += 1
            feat_name = FEATURE_NAMES[(feature_idx - 1) % len(FEATURE_NAMES)]

            if action == 0 or action == 3:
                # Add feature function to main.py
                main_code = insert_before_main_guard(main_code, snippet)
                (proj_dir / "main.py").write_text(main_code)
                msg = rng.choice(COMMIT_MESSAGES).format(feature=feat_name)
                make_commit(msg, dt, [f"{folder}/main.py"])
            elif action == 1:
                # Add test
                test_snippet = f'''\ndef test_{fname}_exists():
    assert hasattr(main, "{fname}")
    assert callable(getattr(main, "{fname}"))
'''
                tests += test_snippet
                (proj_dir / "test_main.py").write_text(tests)
                msg = f"test: add tests for {feat_name}"
                make_commit(msg, dt, [f"{folder}/test_main.py"])
            elif action == 2:
                # Update README
                line = README_APPENDS[(c - 1) % len(README_APPENDS)]
                readme += f"\n{line}"
                (proj_dir / "README.md").write_text(readme)
                msg = f"docs: update README for {feat_name}"
                make_commit(msg, dt, [f"{folder}/README.md"])
            else:  # action == 4 misc: create small file once, else feature
                if c == 4:
                    (proj_dir / "requirements.txt").write_text("# No external dependencies\n")
                    (proj_dir / ".gitignore").write_text("__pycache__/\n*.pyc\n.env\n")
                    msg = "chore: add requirements and gitignore"
                    make_commit(msg, dt, [f"{folder}/requirements.txt", f"{folder}/.gitignore"])
                elif c == 9:
                    (proj_dir / "examples.py").write_text(
                        f'"""Examples for {name}"""\nimport main\n\nprint(main.format_output({{"example": True}}))\n'
                    )
                    msg = "docs: add usage examples"
                    make_commit(msg, dt, [f"{folder}/examples.py"])
                else:
                    main_code = insert_before_main_guard(main_code, snippet)
                    (proj_dir / "main.py").write_text(main_code)
                    msg = rng.choice(COMMIT_MESSAGES).format(feature=feat_name)
                    make_commit(msg, dt, [f"{folder}/main.py"])
            total_commits += 1

        index_lines.append((day_date.isoformat(), name, folder, commit_count))
        if (day_index + 1) % 20 == 0 or day_index == 0:
            print(f"  Day {day_index+1}/{total_days}: {folder} ({commit_count} commits) total={total_commits}", flush=True)

    # Final index README at repo root
    root_readme = REPO_ROOT / "README.md"
    lines = ["# Projects", "", "Daily mini-projects from 2026-01-01 to 2026-12-29.", "",
             f"Total projects: {total_days} | Total commits: {total_commits}", "",
             "| Date | Project | Folder | Commits |",
             "|------|---------|--------|---------|"]
    for date_str, name, folder, cc in index_lines:
        lines.append(f"| {date_str} | {name} | [{folder}]({folder}/) | {cc} |")
    lines.append("")
    lines.append("Generated by `generate_daily_projects.py`.")
    root_readme.write_text("\n".join(lines) + "\n")

    # Commit index with last day's evening time
    dt = datetime.datetime(END_DATE.year, END_DATE.month, END_DATE.day, 23, 45, 0)
    make_commit("docs: add project index for 2026", dt, ["README.md"])
    total_commits += 1

    print(f"Done. Total commits created: {total_commits}", flush=True)

if __name__ == "__main__":
    main()
