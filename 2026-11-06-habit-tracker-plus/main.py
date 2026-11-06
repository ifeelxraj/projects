"""Habit Tracker Plus - habit-tracker-plus

Track entries with categories and summary stats.
"""
from datetime import datetime
from collections import defaultdict

class Tracker:
    def __init__(self):
        self.entries = []

    def add(self, title, category, amount=1):
        entry = {"title": title, "category": category, "amount": amount,
                  "date": datetime.now().isoformat()}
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
        return {"count": len(self.entries), "total": self.total(),
                "categories": self.by_category()}

def main():
    print("Habit Tracker Plus")
    t = Tracker()
    t.add("Sample entry", "general", 10)
    t.add("Another entry", "general", 20)
    print(t.summary())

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


def cache_result(key, value, cache=None):
    """Store a value in a simple cache dict."""
    if cache is None:
        cache = {{}}
    cache[key] = value
    return cache


if __name__ == "__main__":
    main()
