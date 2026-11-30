"""The reviewed topic rotation. A date selects a family, never a live target or a service."""

from datetime import date
from typing import NamedTuple


class Topic(NamedTuple):
    label: str
    title: str
    purpose: str
    question: str


TOPICS = {
    "claude-video": Topic(
        "Claude storyboard & video",
        "Frame Desk",
        "Turn a short, structured storyboard into a captioned motion graphic. Draft it yourself or use the provided brief in Claude. This browser renders the video locally.",
        "Which shot list fits the edit brief and can go straight to the renderer?",
    ),
    "recovery": Topic(
        "Ransomware recovery",
        "Restore Point Desk",
        "Compare fictional backup records against a recovery-time and data-loss budget. This is a recovery tabletop, not a test of any real backup.",
        "Which documented restore point meets this exercise’s recovery requirements?",
    ),
    "release": Topic(
        "Software reliability",
        "Release Observatory",
        "Review synthetic canary measurements, error rate, latency and spare capacity before recommending a release for review.",
        "Which measurement window meets the published release-review budget?",
    ),
    "phishing": Topic(
        "Phishing response",
        "Report Handoff Desk",
        "Practice handling an already-reported suspicious message using incident metadata, an independently verified contact and the right support team. No message bodies or addresses.",
        "Which report has enough documented follow-up for a handoff?",
    ),
    "accessibility": Topic(
        "Interface accessibility",
        "Interface Proof",
        "Check real sRGB text contrast, target dimensions, focus visibility and reduced motion. Meeting this limited profile is not a full accessibility certification.",
        "Which interface sample meets all the checks in this design brief?",
    ),
    "osint": Topic(
        "OSINT source verification",
        "Source Ledger",
        "Review a fictional public-service claim. Trace records to independent original sources, distinguish reprints and surface contradictory or withdrawn evidence. No people or live lookups.",
        "Which evidence packet has enough independent, current originals to merit review?",
    ),
    "claude-tools": Topic(
        "Claude tool development",
        "Tool Contract Bench",
        "Build a Claude-compatible tool definition and test example inputs against its JSON schema locally. Export a prompt pack or expose the validator as a read-only Claude tool. No model call or account is required.",
        "Which proposed tool input conforms to the published contract?",
    ),
    "data-quality": Topic(
        "Data engineering",
        "Import Contract Desk",
        "Validate small synthetic measurement tables before import: identifiers, units, ranges and sampling gaps. Nothing is uploaded or written to a database.",
        "Which table is ready for import under this measurement contract?",
    ),
    "energy": Topic(
        "Sustainable technology",
        "Sun Budget Studio",
        "Compare daily energy and overnight storage budgets for a fictional solar-powered exhibit. This estimates watt-hours; it is not electrical installation advice.",
        "Which exhibit budget covers daytime energy, overnight use and the required reserve?",
    ),
    "audio": Topic(
        "Audio production",
        "Mix Capacity Desk",
        "Budget a small podcast mix using actual PCM sample size, channel count, crossfade length and program duration. No microphone or audio upload is needed.",
        "Which mix fits the delivery window and uncompressed audio budget?",
    ),
}
LEGACY = ("planner", "lantern", "agenda", "ribbon")
LEGACY_LABELS = {
    "planner": "Planning workbench",
    "agenda": "Two-person itinerary planner",
    "lantern": "Switchboard game",
    "ribbon": "Keepsake game",
}
LABELS = {**LEGACY_LABELS, **{k: t.label for k, t in TOPICS.items()}}
EPOCH = date(2026, 11, 30)


def slot(day):
    cycle, index = divmod((day - EPOCH).days, len(TOPICS) + 1)
    return tuple(TOPICS)[index] if index < len(TOPICS) else LEGACY[cycle % len(LEGACY)]
