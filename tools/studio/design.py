"""A small numeric design language. Design text is data, not Python, JS, HTML or a path."""

import ast
import hashlib
import itertools
import json
import math
import re
from dataclasses import dataclass


MAX_INPUT = 10_000
VARIABLES = ("a", "b", "c")
OPERATORS = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/"}
ARITY = {"min": 2, "max": 2, "ceil": 1, "floor": 1, "abs": 1}
FUNCTIONS = {"min": min, "max": max, "ceil": math.ceil, "floor": math.floor, "abs": abs}
# Short, single-line copy only. No URLs, Markdown links, HTML or workflow interpolation.
TEXT = re.compile(r"[A-Za-z0-9][A-Za-z0-9 ,.'!?()\-]*")


class Invalid(ValueError):
    pass


def expect(condition, message):
    if not condition:
        raise Invalid(message)


def text(value, limit=64):
    expect(
        isinstance(value, str) and 1 <= len(value) <= limit and TEXT.fullmatch(value),
        "Expected short plain text, not markup or instructions.",
    )
    return value.strip()


def keys(obj, *fields):
    expect(isinstance(obj, dict) and set(obj) == set(fields), "Unexpected design fields.")


def array(obj, n):
    expect(isinstance(obj, list) and len(obj) == n, f"Expected exactly {n} items.")
    return obj


def parse(source):
    expect(isinstance(source, str) and 0 < len(source) <= 100, "Formula size limit.")
    try:
        root = ast.parse(source.strip(), mode="eval").body
    except (SyntaxError, ValueError, RecursionError) as err:
        raise Invalid("Unreadable formula.") from err
    expect(sum(1 for _ in ast.walk(root)) <= 36, "Formula too complex.")

    def visit(n):
        if isinstance(n, ast.Name) and n.id in VARIABLES:
            return n.id
        if isinstance(n, ast.Constant) and type(n.value) is int and 0 <= n.value <= 1440:
            return n.value
        if isinstance(n, ast.BinOp) and type(n.op) in OPERATORS:
            return (OPERATORS[type(n.op)], visit(n.left), visit(n.right))
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name):
            name = n.func.id
            if name in ARITY and not n.keywords and len(n.args) == ARITY[name]:
                return (name, *(visit(v) for v in n.args))
        raise Invalid("Only a, b, c, bounded integers and approved arithmetic are allowed.")

    tree = visit(root)
    expect(isinstance(tree, tuple), "A result must compute more than an input or constant.")
    interval(tree)
    return tree


def interval(node):
    """Conservative full-domain bounds; division must be defined for *every* valid input."""
    if isinstance(node, int):
        return node, node
    if isinstance(node, str):
        return 1, MAX_INPUT
    op, *args = node
    lo, hi = interval(args[0])
    if len(args) == 1:
        ends = [FUNCTIONS[op](lo), FUNCTIONS[op](hi)]
        if op == "abs" and lo <= 0 <= hi:
            ends.append(0)
        return min(ends), max(ends)
    low, high = interval(args[1])
    if op == "/":
        expect(not low <= 0 <= high, "Possible division by zero.")
    ends = [operation(op, x, y) for x in (lo, hi) for y in (low, high)]
    expect(max(abs(v) for v in ends) <= 10**12, "Formula exceeds the supported range.")
    return min(ends), max(ends)


def operation(op, x, y):
    if op == "+":
        return x + y
    if op == "-":
        return x - y
    if op == "*":
        return x * y
    if op == "/":
        return x / y
    return FUNCTIONS[op](x, y)


def evaluate(node, values):
    if isinstance(node, str):
        return values[VARIABLES.index(node)]
    if isinstance(node, int):
        return node
    op, *rest = node
    args = [evaluate(child, values) for child in rest]
    return FUNCTIONS[op](args[0]) if len(args) == 1 else operation(op, *args)


def javascript(node):
    if not isinstance(node, tuple):
        return str(node)
    op, *rest = node
    args = [javascript(child) for child in rest]
    if op in ARITY:
        return f"Math.{op}({', '.join(args)})"
    return f"({args[0]} {op} {args[1]})"


def shape(node, letters):
    if isinstance(node, str):
        return letters[VARIABLES.index(node)]
    if isinstance(node, int):
        return "#"  # Merely changing a constant does not make a new tool.
    op, *rest = node
    args = [shape(n, letters) for n in rest]
    if op in ("+", "*", "min", "max"):
        args.sort()
    return f"{op}({','.join(args)})"


def digest(obj):
    return hashlib.sha256(json.dumps(obj, separators=(",", ":")).encode()).hexdigest()


@dataclass
class Design:
    spec: dict
    slug: str
    formulas: tuple
    shape_id: str
    behavior_id: str

    def results(self, values):
        return [evaluate(n, values) for n in self.formulas]


def validate(spec):
    keys(spec, "name", "purpose", "inputs", "outputs", "example")
    name = text(spec["name"], 42)
    expect(
        re.fullmatch(r"[A-Za-z]+(?: [A-Za-z]+){1,5}", name),
        "Use a short distinct name without date suffixes.",
    )
    text(spec["purpose"], 180)
    expect(len(spec["purpose"].split()) >= 7, "Describe an actual decision for the couple.")
    inputs, outputs = array(spec["inputs"], 3), array(spec["outputs"], 2)
    for field in inputs + outputs:
        expect(isinstance(field, dict), "Expected a labeled field.")
        keys(field, *(["label", "unit", "formula"] if "formula" in field else ["label", "unit"]))
        text(field["label"], 55)
        text(field["unit"], 28)
    expect(
        all("formula" not in v for v in inputs) and all("formula" in v for v in outputs),
        "Expected input and output roles.",
    )
    expect(
        len({v["label"].lower() for v in inputs + outputs}) == 5,
        "Labels must distinguish the fields.",
    )
    formulas = tuple(parse(o["formula"]) for o in outputs)
    example = spec["example"]
    keys(example, "values", "expected")
    values = array(example["values"], 3)
    expect(all(type(n) is int and 1 <= n <= MAX_INPUT for n in values), "Invalid example inputs.")
    for n, result in zip(formulas, array(example["expected"], 2)):
        expect(
            type(result) in (float, int)
            and math.isfinite(result)
            and math.isclose(evaluate(n, values), result, abs_tol=1e-6, rel_tol=1e-7),
            "The independent worked example disagrees with the formula.",
        )
    # Compare anonymous outputs under all input permutations. Reject relabels,
    # dead inputs, duplicate outputs and coincident behavior on probes.
    probes = list(itertools.product((1, 3, 8, 19), repeat=3))
    tables = [tuple(round(evaluate(n, v), 8) for v in probes) for n in formulas]
    expect(
        all(len(set(col)) > 1 for col in tables) and tables[0] != tables[1], "Degenerate output."
    )
    for axis in range(3):
        expect(
            any(
                any(
                    evaluate(n, v) != evaluate(n, v[:axis] + (23,) + v[axis + 1 :])
                    for n in formulas
                )
                for v in probes
            ),
            "Unused input.",
        )
    structures = min(
        sorted(shape(n, perm) for n in formulas) for perm in itertools.permutations(VARIABLES)
    )
    behavior = min(
        sorted([round(evaluate(n, [v[i] for i in perm]), 8) for v in probes] for n in formulas)
        for perm in itertools.permutations(range(3))
    )
    return Design(
        spec, name.lower().replace(" ", "-"), formulas, digest(structures), digest(behavior)
    )
