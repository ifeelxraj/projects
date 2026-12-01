# Lantern Relay

Light the same constellation from two places. Split the switchboard between you: one partner plays the moon switches, the other the sun.

**Switchboard game · 2026-12-01 IST.** Open `index.html` directly in a browser. You can also serve this folder on any static HTTPS host. Take turns toggling groups of lamps. Match the target pattern with this board’s own switch wiring.

For a two-person call, each partner opens the same edition and numbered activity. The `#card-N` fragment selects a card on a hosted copy; it contains no private answers. Discuss moves aloud. There is no account, live synchronization, analytics or saved personal data. Reloading resets the board.

## Where to start reading

- `edition.json` is this project's rulebook; `rules.js` is the executable implementation compiled for it.
- `cards.js` holds the actual challenges and their checked solution keys. This is a cooperative activity, not a secure exam.
- `play.js`, `studio.css` and `index.html` are the standalone interface. No network libraries, model or server are needed to play.
- Run **`node check.cjs`** here (Node 22+) to independently replay every solution against the compiled project. Planner cards must have exactly one valid plan; board puzzles must have certified shortest solutions.
