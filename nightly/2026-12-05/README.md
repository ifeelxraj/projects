# Azure Source Ledger

**OSINT source verification · 2026-12-05 IST.** Review a fictional public-service claim. Trace records to independent original sources, distinguish reprints and surface contradictory or withdrawn evidence. No people or live lookups.

1. Open `index.html` directly, or serve this folder with any static host. There are no package installs or API keys.
2. Read the acceptance criteria. Edit the synthetic starter in the JSON workbench and choose **Evaluate record** to see each criterion and its evidence.
3. In **Case files**, compare three candidates and check your decision. Exactly one meets this edition’s profile. You can also load any candidate into the workbench. The `#card-N` fragment selects a case; it does not contain your edits.

The fixtures are invented, the rules are educational, and the checks apply only to this profile. No remote lookup, message delivery, file inspection, telemetry, live target or persistent storage. Edits remain on this screen unless you explicitly download an export.


## Where to start reading

`edition.json` defines the contract. `rules.js` evaluates a record independently of the answer key. `cards.js` contains the cases and their expected failed checks. `play.js`, `studio.css` and `index.html` provide the offline UI. Run **`node check.cjs`** in this folder (Node 22+) to replay the entire deck against the emitted engine.
