"""Calculator Mini - calculator-mini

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
    raise ValueError(f"Unsupported expression: {expr}")

def main():
    print("Calculator Mini")
    print("Usage: python main.py <expression>")
    if len(sys.argv) > 1:
        expr = " ".join(sys.argv[1:])
        try:
            print(f"Result: {evaluate(expr)}")
        except Exception as e:
            print(f"Error: {e}")
    else:
        print("Example: 2 + 3")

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


if __name__ == "__main__":
    main()
