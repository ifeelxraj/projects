# Small projects

## Jarvis · your personal command desk

[Open Jarvis](projects/jarvis/) for a local workspace that remembers notes, tracks tasks and plans focus blocks around deadlines. Run `cd projects/jarvis && npm start` with Node 22+. No account or API key; a local language model is optional.

## Tapehouse · trade a fictional day, then explain the result

[Open the trading terminal guide](projects/trading-terminal/). Buy ten shares, advance five simulated minutes, sell, and reconcile every paisa in the journal. [Stock market](projects/stock-market/) has a sector screener and price alerts; [free demo account](projects/free-demo-account/) starts with ₹10 lakh in virtual cash; [finance](projects/finance/) compares monthly spending scenarios without moving funds. **All quotes and companies are fictional.** Start all four with Node 22.13+ and `node projects/trading-terminal/trading_terminal_server.mjs`, then open `http://127.0.0.1:4310/` locally. No paid provider, sign-up email or npm runtime dependency.

**Find the finance commit series:** [Decision fieldbooks and history verification](projects/trading-terminal/trading_terminal_fieldbooks.md). Each of the four folders has 6,240 distinct checked practice cases. Open `/practice/` in the server, or open `Open-Fieldbooks.html` in the portable kit to study without Node or an account.

**Scenario room:** [Three labs, 2,480 checked references and the 2,500-commit delivery audit](projects/trading-terminal/trading_terminal_scenario_room.md). Open `/labs/?case=E-0050` to compare a block order with five clips and export its cost breakdown, or switch to loan payoff and portfolio drawdown. The labs never place orders or read a private desk.

**Liquidity and return labs:** [Payday timing, volume benchmarks, bracket exit bounds and cash-flow-adjusted returns](projects/trading-terminal/trading_terminal_liquidity_guide.md). Start at `/labs/?case=U-0113` to see why a deposit can disguise an investment loss. Each home desk links its worked example. The guide includes the local receipt verifier and the separate 5,000-original branch audit.

**Research labs:** [Four questions to ask of a number](projects/trading-terminal/trading_terminal_research_guide.md). At `/labs/?case=X-0016`, a positive close-price mark is not yet an executable exit. Explore savings goals, fractional loss tails and lot accounting in the same room. This edition adds 9,984 checked references and includes the separate 10,000-commit audit.

## ATM simulator · can this drawer make the exact amount?

[Try the two-note payout](projects/atm-simulator/atm-simulator-payout-guide.md). Taking a large note first can falsely refuse a payable request. Compare the exact mixes, see what a note cap rules out, or print a checked fictional drawer and its receipt. No real account or bank connection is involved.

## CSV Cleaner · compare two exports

[Trace the receiving slip](projects/csv-cleaner/csv-cleaner-comparison-guide.md). When keys repeat, the tool cancels identical copies before showing what remains. Try it on your own CSVs, or print a checked fictional case and send its two source exports with a verification receipt.

## Slot Finder · which rooms stay free?

[Try the room quorum clinic](projects/slot-finder/slot-finder-quorum-guide.md). Two rooms can be available at every minute without the same two rooms lasting an hour. Inspect the handover, compare booking policies or print a self-contained case sheet. The twelve fictional chapters include 9,984 independently checked scheduling queries; no install, calendar account or network service is needed.

**Simultaneous room assignments:** [Can three sessions really fit?](projects/slot-finder/slot-finder-allocation-guide.md) Follow an actual room swap, see which group proves a shortage, or export a reproducible offline seating plan. All 17 venues are fictional.

## Second Line · a backup call for two

[Open the field guide](long-distance/second-line/). Make a plan on two clocks, exchange a plan and reply, then practice responding to an unexpected account change. An optional fictional coaching brief works with your own Claude Pro chat in English, Hindi or Hinglish; the app sends nothing. For the standalone version, unzip **Second-Line-offline-field-guide** from [Project checks](https://github.com/ifeelxraj/projects/actions/workflows/project-checks.yml) and open `Second-Line.html`.

## Signal School · practice all the field topics together

[Open the evidence desk guide](projects/signal-school/). Diagnose synthetic project evidence across 12 courses, learn from a changed measurement, and turn a checked review into a motion website. The **Signal-School-offline-classroom** artifact in [Project checks](https://github.com/ifeelxraj/projects/actions/workflows/project-checks.yml) contains all 72 project briefs, 9,216 checked cases and a double-click offline app. From source: `make -C projects/signal-school serve`.

## Fieldwork · a different project at 8 PM India time

Open the [evening project shelf](nightly/) or the [topic calendar and guide](tools/projects-evening-publisher.md#the-topic-rotation). **Ten nights out of eleven** are practical labs: Claude tools and storyboard-to-video, ransomware recovery, phishing response, OSINT source verification, software reliability, accessibility, data engineering, energy and audio. The eleventh keeps a legacy couples project in the mix.

GitHub builds and tests each standalone app without a laptop, prompt, local staging or paid AI key. `make evening-topics` shows the next 11 slots. To try the topics before they publish, see the guide’s offline demo atlas command.

## Phasepress · make a motion website

[Open the studio guide](projects/phasepress/README.md) to compose a one-page site from 480 motion scores, edit its keyframes and export a single offline HTML file. Optional: write an editable Claude brief and validate its JSON reply; no API key needed. The portable kit from [Project checks](https://github.com/ifeelxraj/projects/actions/workflows/project-checks.yml) includes a double-click editor, finished example, working JSON and prompt. Or run `make -C projects/phasepress serve` from this checkout.

## Between Us · projects for long-distance couples

[Open the collection guide](long-distance/) for setup, privacy and the two-person walkthrough. Start the web apps with `cd long-distance && npm start` (Node 22+, no API keys). Open `http://localhost:3000/` on the host; to invite someone elsewhere, share a reachable HTTPS deployment, **not** a localhost URL.

| Project | What it does | A good first code file | Status |
| --- | --- | --- | --- |
| [Second Line](long-distance/second-line/) | Plan a backup check-in, rehearse a suspicious request and optionally practice with Claude Pro. | [Callback windows](long-distance/second-line/second_line_plan.mjs) | Runnable · two-station plan |
| [Mixtape for Two](long-distance/mixtape/) | Invite a partner, queue YouTube videos or Spotify tracks and share a playhead. | [Room and queue rules](long-distance/mixtape/mixtape_queue.mjs) | Runnable · live room |
| [Petal Diary](long-distance/petal-diary/) | Log a period, mood and private journal entry on a calendar. | [Daily check-in model](long-distance/petal-diary/petal_diary_model.mjs) | Runnable · device only |
| [Red-Letter Days](long-distance/red-letter-days/) | Circle anniversaries and reunions, count down and export calendar dates. | [Anniversary recurrence](long-distance/red-letter-days/red_letter_days_occurrences.mjs) | Runnable · local + invites |
| [Pocket Album](long-distance/pocket-album/) | Keep anniversary photo albums and exchange a selected album as a file. | [Photo and album rules](long-distance/pocket-album/pocket_album_model.mjs) | Runnable · local + parcels |
| [Open When](long-distance/open-when/) | Write a love letter to open later; optionally seal its link with a passphrase. | [Letterbox rules](long-distance/open-when/open_when_letters.mjs) | Runnable · local + links |
| [Date Night Post](long-distance/date-night/) | Draw a date idea and plan a call across two time zones. | [Two-clock scheduling](long-distance/date-night/date_night_zones.mjs) | Runnable · local + invites |
| [Halfway Home](long-distance/halfway-home/) | Coordinate two different street maps using one set of compass signals. | [Paired signal rules](long-distance/halfway-home/halfway_home_signals.mjs) | Runnable · Twin maps |
| [Common Hours](long-distance/common-hours/) | Compare seven days of recurring windows in two local time zones. | [Weekly overlap](long-distance/common-hours/common_hours_windows.mjs) | Runnable · Two clocks |
| [Counterpart Café](long-distance/counterpart-cafe/) | Deduce a unique café order from two different service slips. | [Order rules](long-distance/counterpart-cafe/counterpart_cafe_orders.mjs) | Runnable · Two clues |
| [Sidewalk Post](long-distance/sidewalk-post/) | Walk a short trail separately, then combine both sets of stamps. | [Walk & stamp rules](long-distance/sidewalk-post/sidewalk_post_route.mjs) | Runnable · Postcard walk |
| [Lantern Relay](long-distance/lantern-relay/) | Solve a constellation with complementary switches and mail the next turn. | [Switches & passes](long-distance/lantern-relay/lantern_relay_table.mjs) | Runnable · Turn by turn |

## General-purpose projects

The following general-purpose projects are runnable. You don't need to read or run them in order.
**Click a project name for its instructions**, or use the code link to see how
that program works.

| Project | What it's for | A good first code file | Status |
| --- | --- | --- | --- |
| [Jarvis](projects/jarvis/) | Capture tasks and notes, plan a focus block and use a private command stream. | [The local command engine](projects/jarvis/public/jarvis-engine.mjs) | Runnable · web desk + CLI; [backup preview and restore](projects/jarvis/#back-up-or-restore-a-workspace) |
| [Tapehouse · stock market](projects/stock-market/) | Explore a fictional intraday equity tape. | [Replay and quotes](projects/stock-market/stock_market_tape.mjs) | Runnable · screener + drawdown lab |
| [Tapehouse · finance planner](projects/finance/) | Compare monthly cash flow, reserves and one-off expenses. | [Cash-flow projection](projects/finance/finance_runway.mjs) | Runnable · cash flow + payoff lab |
| [Tapehouse · free demo account](projects/free-demo-account/) | Open and reconnect a private virtual-money desk. | [Transactional desk store](projects/free-demo-account/demo_account_store.mjs) | Runnable · paper desk + cost attribution |
| [Tapehouse · trading terminal](projects/trading-terminal/) | Place and settle virtual market and limit orders. | [Paper exchange engine](projects/trading-terminal/trading_terminal_exchange.mjs) | Runnable · terminal + execution lab |
| [Signal School](projects/signal-school/) | Diagnose a project from synthetic evidence and verify the proposed repairs. | [Decision scorer](projects/signal-school/signal_school_engine.mjs) | Runnable · evidence lab |
| [Phasepress](projects/phasepress/) | Compose and export an animated editorial website in the browser. | [HTML publisher](projects/phasepress/phasepress_render.mjs) | Runnable · kinetic site studio |
| [ATM simulator](projects/atm-simulator/) | Deposit and withdraw fictional money, or quote an exact note mix from a limited drawer. No real banking. | [The ATM menu and prompts](projects/atm-simulator/src/atm_simulator_session.cpp) | Complete |
| [CSV cleaner](projects/csv-cleaner/) | Check a spreadsheet saved as CSV, spot bad rows, and write a tidy copy without editing the original. | [How a row gets cleaned](projects/csv-cleaner/csvclean/csv_cleaner_pipeline.py) | Complete |
| [Slot finder](projects/slot-finder/) | Give it working hours and room bookings; it tells you when a meeting will fit. | [How it finds gaps between bookings](projects/slot-finder/slotfind/slot_finder_free_time.py) | Complete |

## See a program in action

From the repository root, pick one demo. The ATM needs GNU Make and a C++17
compiler; the two Python demos use Make, a shell and Python 3.9 or later. Phasepress uses Node 22+.

```sh
make -C projects/atm-simulator demo   # replay a deposit, a withdrawal and a statement
make -C projects/csv-cleaner demo     # turn three messy stock rows into two clean rows
make -C projects/slot-finder demo     # suggest two meeting times in a shared morning
make -C projects/phasepress demo      # validate and print a three-section motion site
```

Want to see the Python projects work together? The [booking import example](examples/availability/)
cleans a room-booking table before looking for free time. Its sample produces
30-minute meetings starting at **10:30** and **11:30**.

## How to read the filenames

- **Program code** names the project and the job. For example, `atm_simulator_account.hpp` holds the balance rules, `csv_cleaner_reader.py` reads table rows, and `slot_finder_time_ranges.py` handles start and end times. Each project's README has a short file-by-file guide.
- **`test_…` means an automated check**, not another app. For example, `test_csv_cleaner_sort_order.py` checks the CSV cleaner's sorting rule. **`examples/`** contains sample data and demos.
- **`README.md`** is the guide GitHub opens when you visit a folder. **`Makefile`** contains shortcuts like `make demo`. Python's **`__init__.py`** and **`__main__.py`** keep their standard names so the packages and `python3 -m` commands still work.

**For maintainers:** [`tools/`](tools/) checks the project list and prepares the daily brief;
[`.github/workflows/`](.github/workflows/) runs checks on GitHub. Neither is another project.
Run `make test` to check the repository or `python3 tools/projects_daily_brief.py` to read the
latest [work log](logs/). The [contributor guide](CONTRIBUTING.md) covers the workflow.

**Scheduled delivery:** the [8 PM IST project studio](tools/projects-evening-publisher.md) schedules builds before 8, verifies the project and targets **20:00 Delhi time (14:30 UTC)** for the branch push. Each edition has 100, 150, 200, 250 or 300 original checked commits. Timers can be delayed; [recovery](tools/projects-evening-publisher.md#if-nothing-appeared-at-8) never publishes a duplicate. The studio’s [Run workflow button](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml) is a preview. For an independent **laptop-off** timer and the one-time PR setting for profile credit, see the [browser-only cloud setup](tools/ops/managed-clock.md).
