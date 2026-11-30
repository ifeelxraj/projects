"""Construct *records* with known outcomes. No command generation, network or private data.

Each maker returns a good record and distinct, named ways that evidence could fail.
The separately implemented JS engine must corroborate the answer and every witness.
"""

from copy import deepcopy
import json
import random
from pathlib import Path

from ..design import digest
from .catalog import TOPICS

HERE = Path(__file__).resolve().parent
ORIGINS = [
    "Civic register",
    "Library bulletin",
    "Transit board",
    "Town archive",
    "Park log",
    "Museum catalog",
    "Planning minute",
    "Exhibit journal",
]
CLAIMS = [
    "Library opening hours",
    "Public garden reopening",
    "Exhibit start date",
    "Bus timetable revision",
    "Archive reading-room hours",
    "Museum admission window",
    "Market calendar change",
]
IMPACTS = {
    "reported only": "mail review",
    "account details shared": "account support",
    "a file was opened": "device support",
    "a payment was made": "payment support",
}
CONTRACTS = [  # (tool, record, text field, count field, category field, choices)
    (
        "record_exhibit",
        "an exhibit label",
        "caption",
        "display_days",
        "medium",
        ["print", "ceramic", "textile", "paper"],
    ),
    (
        "index_chapter",
        "a podcast chapter",
        "heading",
        "seconds",
        "segment",
        ["interview", "credits", "essay", "music"],
    ),
    (
        "file_workshop",
        "a workshop listing",
        "session",
        "seats",
        "track",
        ["writing", "design", "craft", "science"],
    ),
    (
        "catalog_book",
        "a library entry",
        "title",
        "pages",
        "shelf",
        ["fiction", "history", "art", "reference"],
    ),
]
MOTIFS = ["orbit", "steps", "wave", "tiles"]
SCENES = (
    [  # Fictional, original micro-explainers. A deck contains usable shot lists, not prompts alone.
        (
            "Daylight",
            "Trace the light",
            "Compare two readings",
            "Mark the longest shadow",
            "Sketch the daily curve",
        ),
        (
            "Field notes",
            "Set a question",
            "Collect one observation",
            "Compare the records",
            "Write a careful conclusion",
        ),
        (
            "Color study",
            "Choose a foreground",
            "Set a quiet background",
            "Measure the contrast",
            "Proof the smallest caption",
        ),
        (
            "Sound check",
            "Mark the first beat",
            "Trim the long pause",
            "Shape the crossfade",
            "Leave room for the ending",
        ),
        (
            "Paper circuit",
            "Draw a path",
            "Follow the pattern",
            "Find the repeated shape",
            "Make a paper diagram",
        ),
        (
            "Archive",
            "Read the label",
            "Trace the original",
            "Group repeated copies",
            "Keep the uncertainty visible",
        ),
        (
            "City garden",
            "Mark a planting bed",
            "Count the new leaves",
            "Plot the weekly change",
            "Share the garden notes",
        ),
        (
            "Release notes",
            "Describe the change",
            "Read the measurements",
            "Review the result",
            "Write the next checkpoint",
        ),
    ]
)
ADJECTIVES = "Amber Azure Birch Brass Cedar Chalk Cobalt Copper Coral Cotton Dune Elm Fern Flint Glass Granite Ivory Jade Linen Maple Moss Ochre Onyx Pearl Pine Quartz Reed Sable Slate Willow".split()
SITES = "Annex Arcade Archive Atelier Atrium Bureau Cottage Depot Exchange Forum Gallery Garden Hall Junction Kiosk Library Loft Market Mill Museum Observatory Pavilion Pier Press Station Studio Terrace Theater Workshop Yard".split()


def profile(kind, r):
    n = r.randint
    if kind == "recovery":
        return dict(rpoHours=n(4, 48), rtoMinutes=n(45, 240), drillDays=n(7, 90))
    if kind == "phishing":
        return dict(ackMinutes=n(10, 90), handoffMinutes=n(12, 120), updateHours=n(2, 24))
    if kind == "osint":
        age = n(7, 120)
        return dict(
            maxAge=age, origins=n(2, 5), archived=n(1, 2), archiveAge=n(2, min(40, age - 1))
        )
    if kind == "release":
        return dict(
            minRequests=n(10, 120) * 100,
            maxErrorBps=n(5, 100),
            p95Ms=n(100, 650),
            sparePct=n(10, 40),
        )
    if kind == "accessibility":
        return dict(
            contrast100=r.choice([450, 700]),
            targetPx=n(28, 56),
            textPx=n(14, 22),
            motionMs=n(50, 350),
        )
    if kind == "data-quality":
        unit, lo, hi = r.choice([("percent", 0, 100), ("mm", 0, 900), ("lux", 0, 2000)])
        return dict(
            unit=unit, low=lo + n(0, 9), high=hi - n(0, 15), minRows=n(3, 6), gapMinutes=n(4, 60)
        )
    if kind == "energy":
        return dict(
            yieldPct=n(65, 90), reservePct=n(12, 40), spareWh=n(12, 150), nightHours=n(4, 12)
        )
    if kind == "audio":
        return dict(minSeconds=n(20, 70), maxSeconds=n(105, 250), maxMiB=n(24, 80), maxGap=n(2, 12))
    if kind == "claude-tools":
        name, task, text, qty, category, choices = r.choice(CONTRACTS)
        # Values checked by the contract, not a model-specific private API.
        return dict(
            tool=name,
            task=task,
            text=text,
            qty=qty,
            category=category,
            choices=sorted(r.sample(choices, 3)),
            minText=n(3, 8),
            maxText=n(35, 80),
            minQty=n(1, 8),
            maxQty=n(35, 600),
        )
    if kind == "claude-video":
        width, height = r.choice([(480, 270), (360, 360), (270, 480)])
        return dict(
            width=width,
            height=height,
            fps=r.choice([8, 10, 12]),
            shots=n(2, 4),
            minFrames=n(6, 10),
            maxFrames=n(15, 30),
            captionLimit=n(32, 64),
            motifs=sorted(r.sample(MOTIFS, 3)),
        )
    raise ValueError("Unknown lab topic")


def record(kind, p, r):
    """The mutation name is an independent expected failed check, not a display answer."""
    n = r.randint
    if kind == "recovery":
        # All quantities are aggregates. There are no files, paths, payloads or system operations.
        rate = n(12, 75)
        size = n(1, max(1, (p["rtoMinutes"] - 10) * rate * 60 // 1024))
        good = dict(
            age_hours=n(0, p["rpoHours"]),
            size_gib=size,
            read_mib_s=rate,
            validation_min=n(2, 9),
            last_drill_days=n(0, p["drillDays"]),
            isolated=True,
            integrity_checked=True,
            before_incident=True,
        )
        bad = {
            "loss": {"age_hours": p["rpoHours"] + n(1, 9)},
            "time": {"validation_min": p["rtoMinutes"] + 1},
            "drill": {"last_drill_days": p["drillDays"] + n(1, 9)},
            "isolation": {"isolated": False},
            "integrity": {"integrity_checked": False},
            "boundary": {"before_incident": False},
        }
    elif kind == "phishing":
        impact = r.choice(list(IMPACTS))
        ack = n(1, p["ackMinutes"])
        hand = n(1, p["handoffMinutes"])
        good = dict(
            reported_minute=n(0, 720),
            effect=impact,
            assigned_desk=IMPACTS[impact],
            evidence_recorded=True,
            separate_channel=True,
            next_update_hours=n(1, p["updateHours"]),
        )
        good["ack_minute"] = good["reported_minute"] + ack
        good["handoff_minute"] = good["ack_minute"] + hand
        bad = {
            "route": {
                "assigned_desk": r.choice([s for s in IMPACTS.values() if s != IMPACTS[impact]])
            },
            "evidence": {"evidence_recorded": False},
            "contact": {"separate_channel": False},
            "update": {"next_update_hours": p["updateHours"] + 1},
            "handoff": {"handoff_minute": good["ack_minute"] + p["handoffMinutes"] + n(1, 20)},
            "ack": {
                "ack_minute": good["reported_minute"] + p["ackMinutes"] + 1,
                "handoff_minute": good["reported_minute"] + p["ackMinutes"] + 2,
            },
        }
    elif kind == "osint":
        roots = r.sample(ORIGINS, p["origins"])
        sources = [
            dict(
                origin=s,
                form="original",
                stance="supports",
                age_days=n(0, p["maxAge"]),
                capture_age_days=0,
                withdrawn=False,
            )
            for s in roots
        ]
        for source in sources:
            source["capture_age_days"] = n(0, min(source["age_days"], p["archiveAge"]))
        copies = [{**sources[0], "form": "reprint"}]
        good = dict(claim=r.choice(CLAIMS), sources=[*sources, *copies])
        bad = {
            "origins": {"sources": [{**s, "origin": roots[0]} for s in good["sources"]]},
            "archive": {
                "sources": [
                    {**s, "age_days": p["maxAge"], "capture_age_days": p["archiveAge"] + 1}
                    for s in good["sources"]
                ]
            },
            "conflict": {"sources": [*good["sources"], {**sources[0], "stance": "disputes"}]},
        }
    elif kind == "release":
        requests = p["minRequests"] + n(0, 40000)
        capacity = n(300, 1500)
        good = dict(
            requests=requests,
            failed=n(0, requests * p["maxErrorBps"] // 10000),
            p95_ms=n(25, p["p95Ms"]),
            peak_rps=n(10, capacity * (100 - p["sparePct"]) // 100),
            capacity_rps=capacity,
        )
        bad = {
            "sample": {"requests": p["minRequests"] - 1, "failed": 0},
            "errors": {"failed": requests * p["maxErrorBps"] // 10000 + 1},
            "latency": {"p95_ms": p["p95Ms"] + n(1, 90)},
            "capacity": {"peak_rps": capacity},
        }
    elif kind == "accessibility":
        dark = n(0, 40)
        light = n(220, 255)
        good = dict(
            ink="#" + ("%02x" % dark) * 3,
            paper="#" + ("%02x" % light) * 3,
            text_px=n(p["textPx"], 32),
            target_width_px=n(p["targetPx"], 80),
            target_height_px=n(p["targetPx"], 80),
            focus_visible=True,
            reduced_motion_ms=n(0, p["motionMs"]),
        )
        bad = {
            "contrast": {"ink": good["paper"]},
            "size": {"text_px": p["textPx"] - 1},
            "target": {"target_height_px": p["targetPx"] - 1},
            "focus": {"focus_visible": False},
            "motion": {"reduced_motion_ms": p["motionMs"] + n(1, 80)},
        }
    elif kind == "data-quality":
        rows = []
        t = n(0, 120)
        base = n(10, 800)
        for i in range(n(p["minRows"], p["minRows"] + 3)):
            t += n(1, p["gapMinutes"])
            rows.append(dict(id=base + i, minute=t, unit=p["unit"], value=n(p["low"], p["high"])))
        good = {"rows": rows}

        def last(**edits):
            return {"rows": [*rows[:-1], {**rows[-1], **edits}]}

        bad = {
            "unique": last(id=rows[0]["id"]),
            "unit": last(unit="unspecified"),
            "range": last(value=p["high"] + n(1, 20)),
            "cadence": last(minute=rows[-2]["minute"] + p["gapMinutes"] + 1),
            "volume": {"rows": rows[: p["minRows"] - 1]},
        }
    elif kind == "energy":
        load = n(10, 150)
        hours = n(2, 10)
        sun = n(2, 8)
        night = n(2, 25)
        need = load * hours + night * p["nightHours"]
        panel = (100 * (need + p["spareWh"]) + sun * p["yieldPct"] - 1) // (
            sun * p["yieldPct"]
        ) + n(0, 80)
        storage = (100 * night * p["nightHours"] + 99 - p["reservePct"]) // (
            100 - p["reservePct"]
        ) + n(0, 210)
        good = dict(
            day_load_w=load,
            day_hours=hours,
            night_load_w=night,
            panel_w=panel,
            sun_hours=sun,
            storage_wh=storage,
        )
        bad = {"balance": {"panel_w": 1}, "overnight": {"storage_wh": 1}}
    elif kind == "audio":
        gap = n(0, p["maxGap"])
        music = n(8, 25)
        cross = n(0, min(6, music))
        seconds = n(max(75, p["minSeconds"]), min(100, p["maxSeconds"]))
        good = dict(
            voice_s=seconds - music - gap + cross,
            music_s=music,
            gap_s=gap,
            crossfade_s=cross,
            rate_hz=r.choice([22050, 44100, 48000]),
            bits=r.choice([16, 24]),
            channels=1,
        )
        bad = {
            "window": {"voice_s": p["maxSeconds"] + 30},
            "storage": {"rate_hz": 192000, "bits": 32, "channels": 8},
            "pause": {"gap_s": p["maxGap"] + 1},
            "overlap": {"crossfade_s": music + 1},
        }
    elif kind == "claude-tools":
        good = {
            p["text"]: r.choice(ADJECTIVES) + " " + r.choice(SITES),
            p["qty"]: n(p["minQty"], p["maxQty"]),
            p["category"]: r.choice(p["choices"]),
        }
        bad = {
            "quantity": {p["qty"]: p["maxQty"] + 1},
            "category": {p["category"]: "unlisted"},
            "keys": {"unrequested_field": True},
            "text": {p["text"]: "x"},
        }
    elif kind == "claude-video":
        theme, *lines = r.choice(SCENES)
        chosen = [lines[i] for i in sorted(r.sample(range(len(lines)), p["shots"]))]
        shots = [
            dict(caption=s, frames=n(p["minFrames"], p["maxFrames"]), motif=r.choice(p["motifs"]))
            for s in chosen
        ]
        good = dict(title=theme, shots=shots)

        def first(**edits):
            return {"shots": [{**shots[0], **edits}, *shots[1:]]}

        bad = {
            "count": {"shots": shots[:-1]},
            "frames": first(frames=p["maxFrames"] + 1),
            "caption": first(caption=""),
            "motif": first(motif=next(m for m in MOTIFS if m not in p["motifs"])),
        }
    else:
        raise ValueError("Unknown lab topic")
    return good, bad


def signature(kind, rules):
    return digest(
        [
            "field-lab/v1",
            kind,
            sorted((k, v) for k, v in rules.items() if k not in ("task", "tool")),
        ]
    )


def build(kind, day, count, used, names):
    r = random.Random(f"field-lab/v1:{kind}:{day}")
    for _ in range(512):
        p = profile(kind, r)
        fingerprint = signature(kind, p)
        if fingerprint not in used:
            break
    else:
        raise ValueError("Cannot find a distinct lab contract; refusing a renamed repeat.")
    topic = TOPICS[kind]
    name = r.choice(ADJECTIVES) + " " + topic.title
    if name in names:
        name += " · " + fingerprint[:6]
    labels = r.sample([f"{a} {s}" for a in ADJECTIVES for s in SITES], count)
    seen = set()
    cards = []
    for _ in range(count * 60):
        doc, mutations = record(kind, p, r)
        key = json.dumps(doc, sort_keys=True)
        if key in seen:
            continue
        seen.add(key)
        options = [(doc, None)]
        for fail in r.sample(list(mutations), 2):
            options.append(({**deepcopy(doc), **mutations[fail]}, fail))
        r.shuffle(options)
        witness = [v for _, v in options]
        cards.append(
            dict(
                title=labels[len(cards)],
                records=[v for v, _ in options],
                answer=witness.index(None),
                witness=witness,
            )
        )
        if len(cards) == count:
            break
    else:
        raise ValueError("Not enough distinct usable case files.")
    return (
        dict(
            format=2,
            day=day,
            kind=kind,
            name=name,
            purpose=topic.purpose,
            question=topic.question,
            label=topic.label,
            rules=p,
            fingerprint=fingerprint,
        ),
        cards,
    )


def compile_js(meta):
    kind = meta["kind"]
    if kind not in TOPICS:
        raise ValueError("Unknown field lab")
    # Only reviewed local templates and JSON constants. Never interpolate user code or paths.
    header = (
        'globalThis.NightGame = (() => {\n"use strict";\nconst meta = '
        + json.dumps(meta, ensure_ascii=True, allow_nan=False)
        + ";\nconst p=meta.rules;\n"
    )
    extra = (
        ", toolPack"
        if kind == "claude-tools"
        else ", storyBrief, storySchema, subtitles, frameAt" if kind == "claude-video" else ""
    )
    adapter = (HERE / "mcp.cjs").read_text() if extra else ""
    return (
        header
        + (HERE / "engines" / "common.js").read_text()
        + "\n"
        + (HERE / "engines" / f"{kind}.js").read_text()
        + f"\nreturn {{meta,inspect,policy{extra}}};\n}})();\n"
        + adapter
    )
