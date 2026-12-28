"""Todo List X - todo-list-x

A simple task manager with add, complete and list features.
"""
import json
from datetime import datetime

class TodoList:
    def __init__(self):
        self.tasks = []

    def add(self, title, priority="medium"):
        task = {"id": len(self.tasks) + 1, "title": title, "priority": priority,
                 "done": False, "created": datetime.now().isoformat()}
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
        return {"total": total, "done": done, "pending": total - done}

def main():
    print("Todo List X")
    todos = TodoList()
    todos.add("Learn Python", "high")
    todos.add("Build a project", "medium")
    todos.complete(1)
    print(todos.stats())
    for t in todos.list_all():
        mark = "x" if t["done"] else " "
        print(f" [{mark}] {t['title']} ({t['priority']})")

def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry


def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")


def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache


def sort_items(items, key=None, reverse=False):
    """Sort items with optional key."""
    return sorted(items, key=key, reverse=reverse)


def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry


def get_stats(items):
    """Return basic stats for a list of items."""
    if not items:
        return {{"count": 0}}
    return {{"count": len(items), "sample": items[0]}}


def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")


def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache


def paginate(items, page=1, per_page=10):
    """Paginate a list of items."""
    start = (page - 1) * per_page
    return items[start:start + per_page]


def sort_items(items, key=None, reverse=False):
    """Sort items with optional key."""
    return sorted(items, key=key, reverse=reverse)


def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry


def get_stats(items):
    """Return basic stats for a list of items."""
    if not items:
        return {{"count": 0}}
    return {{"count": len(items), "sample": items[0]}}


def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")


def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache


def paginate(items, page=1, per_page=10):
    """Paginate a list of items."""
    start = (page - 1) * per_page
    return items[start:start + per_page]


def sort_items(items, key=None, reverse=False):
    """Sort items with optional key."""
    return sorted(items, key=key, reverse=reverse)


def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry


def get_stats(items):
    """Return basic stats for a list of items."""
    if not items:
        return {{"count": 0}}
    return {{"count": len(items), "sample": items[0]}}


def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")


def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache


def paginate(items, page=1, per_page=10):
    """Paginate a list of items."""
    start = (page - 1) * per_page
    return items[start:start + per_page]


def sort_items(items, key=None, reverse=False):
    """Sort items with optional key."""
    return sorted(items, key=key, reverse=reverse)


def log_event(event, details=None):
    """Log an event with timestamp."""
    from datetime import datetime
    entry = {{"event": event, "details": details, "time": datetime.now().isoformat()}}
    return entry


def get_stats(items):
    """Return basic stats for a list of items."""
    if not items:
        return {{"count": 0}}
    return {{"count": len(items), "sample": items[0]}}


def sanitize(text):
    """Remove potentially unsafe characters."""
    if not isinstance(text, str):
        return text
    return text.strip().replace("<", "").replace(">", "")


if __name__ == "__main__":
    main()
