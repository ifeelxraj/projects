# Signal School · the evidence desk

A field manual you can play. Read a project brief and its raw measurements, mark the gates that should hold the project, and check your decision. Compare a proposed repair or ask what happens when a single piece of evidence changes. The data is synthetic; the calculations are real and reproducible.

## Open it

- **No install:** download **Signal-School-offline-classroom** from a successful [Project checks run](https://github.com/ifeelxraj/projects/actions/workflows/project-checks.yml), unzip it and double-click **`Signal-School.html`** in a modern browser. The full classroom works offline. Sign-in may be required to download GitHub artifacts; they expire after 14 days. `sample-lesson.html` is a finished teaching site, not the editor.
- **From this checkout:** run `make -C projects/signal-school serve` and open `http://localhost:4104/` on that machine. Serve only this project directory. The source uses ES modules and relative data requests, so open it over HTTP rather than double-clicking the source `index.html`.
- **Terminal only:** with Node 22+, run `node projects/signal-school/signal_school_cli.mjs drill motion.press.077`. This prints the blind evidence packet, not its answer. No dependency install, model account or network is required.

### Try one review

1. Use **Find a brief** to find *Museum kiosk*. Each gate gives its raw readings, the allowed limit, and a **Calculation** disclosure. Equality passes. Mark every hold, then **Check my review**. A gate is one independent decision, not a grade on the whole project.
2. In **Workbench**, edit one raw reading, run a single-gate counterfactual, or test the proposed repairs. **Transfer the brief** compares two sets of limits on exactly the same evidence. The reference case never changes.
3. In **Notebook**, export a receipt, spreadsheet or plain-language field report. Receipts carry observations and your marks; import validates the observations against the reference and recomputes the result. **Save checked result** is opt-in; it keeps only case IDs and error counts on this device (up to 160). It is not a shared account, public score, or GitHub achievement.
4. In **Atlas**, find examples of two simultaneous gate outcomes, follow a four-course assignment, or choose **Complete field day** to visit all twelve. Each checkpoint requires an exact review before advancing. A separate five-case session counts only the first review of each case.
5. Want a motion website? After grading, choose **Notebook → Download Phasepress project**. Import it in [Phasepress](../phasepress/) to edit and publish a script-free eight-section lesson site. The portable kit includes an example that opens with JavaScript disabled.

**Optional Claude handoff:** Workbench → **Open prompt desk**. Edit the assignment prompt and copy it yourself. Paste a reply shaped like `{"id":"motion.press.077","holds":[]}`; **Validate** checks the case ID and known gates, not whether the answer is correct. **Use these marks** and then grade it. No model is called by the app or CI, and a reply is never executed as code. A hosted bookmark contains only the case ID. Don't put private material in prompts or exported notes.

## What's inside

| Course | A decision you'll measure | Example case |
| --- | --- | --- |
| Storyboard & video | Caption characters per second against available reading time | `storyboard.kiosk.084` |
| Ransomware recovery planning | Restore plus verification time; separately held copies | `recovery.catalog.058` |
| Release reliability | Defects per thousand and the slower regional p95 | `release.reader.033` |
| Reported phishing response | Independent contact-route evidence and ownership at handoff | `response.shift.099` |
| Accessible interfaces | Linear-luminance contrast, focus, reflow and keyboard coverage | `inclusive.kiosk.116` |
| OSINT source verification | Independent primary origins after deduplicating shared origins | `sources.archive.053` |
| Claude tool contracts | Required fields, invalid-sample rejection, read-only scope | `contracts.index.066` |
| Data quality | Duplicate identifiers, unknown units and partition gaps | `pipelines.stock.018` |
| Solar energy budgets | Usable watt-hours after losses and protected reserves | `solar.shelf.097` |
| Audio post-production | Finished programme length after crossfades and available headroom | `sound.radio.047` |
| Two-person planning | Actual overlap of two time intervals, not their combined length | `together.lantern.041` |
| Motion websites | Ink/paper contrast, overflow, entrance time and still-mode proofs | `motion.film.026` |

The defensive courses are tabletop reviews: **no live targets, personal profiles, message bodies, network scanning, file modification or deployment**. Accessibility and energy exercises are limited design briefs, not certification or installation advice.

## Why 9,216 cases?

There are **12 courses × 6 independently specified project briefs × 128 possible pass/hold combinations** of seven gates. Every combination occurs **once per brief**. That's **72 policies and 84 course-specific gates**, not 9,216 different policies. A row is more than a mask: it carries the raw readings, expected holds, replacement observations that clear each hold, and a counterfactual that reverses exactly one decision. Coverage is deliberately exhaustive, **not an estimate of real-world failure rates**.

[`cases/`](cases/) stores one small JSONL pack per brief so alternative implementations can consume stable cases without running a generator. The first line has ordinal `001`; the number does not encode the answer. Each reference case has its own disclosed generated-case commit. Node compares rational quantities before rounding; the Python reference uses `fractions.Fraction` and checks exact regeneration. See the [format and contribution guide](signal_school_reference.md) to reproduce a result or report an actual mismatch.

### Reproduce the checks

From the repo root, Node 22+ and Python 3.9+:

```sh
make -C projects/signal-school test full demo
node projects/signal-school/signal_school_cli.mjs courses
node projects/signal-school/signal_school_cli.mjs grade motion.press.077 settle contrast
node projects/signal-school/signal_school_cli.mjs transfer motion.press.077 journal
make verify
```

The `grade` example illustrates the input shape; it is **not** the reference answer. To build a portable classroom (the bundler is build-time only):

```sh
npm ci --prefix tools/phasepress-pack --include=optional --ignore-scripts --no-audit --no-fund
mkdir -p build
node tools/phasepress-pack/signal_school_package.mjs build/Classroom
```

The destination must **not** already exist. The [Chromium scenario](../../long-distance/browser-tests/signal_school_smoke.mjs) exercises real downloads, imports and offline navigation. Install the locked browser driver with `npm ci --prefix long-distance/browser-tests --ignore-scripts`, then run `CHROME_PATH=/path/to/chrome node long-distance/browser-tests/signal_school_smoke.mjs build/Classroom/Signal-School.html`.

### Where to start reading

- [Course contracts](courses/) and [browser scorer](signal_school_engine.mjs) — what measurements mean, including rates and bounds.
- [Python case author](signal_school_author.py) and [independent rational audit](signal_school_audit.py) — raw data, reproducibility and complete decision coverage; no Git integration in either.
- [Application entry](signal_school_desk.mjs) and [Phasepress adapter](signal_school_folio.mjs) — turn one verified review into an editable lesson.
