# Willow Frame Desk

**Claude storyboard & video · 2026-12-11 IST.** Turn a short, structured storyboard into a captioned motion graphic. Draft it yourself or use the provided brief in Claude. This browser renders the video locally.

1. Open `index.html` directly, or serve this folder with any static host. There are no package installs or API keys.
2. Read the acceptance criteria. Use **Build Claude brief** to get a writing prompt or edit the starter yourself. Paste storyboard JSON into the editor, scrub the canvas, then **Render video → Download video** for a silent WebM. Keep the tab visible during real-time recording. You can export JSON and WebVTT captions even without WebM support. Claude does not render the video and is not called by this app.
3. In **Case files**, compare three candidates and check your decision. Exactly one meets this edition’s profile. You can also load any candidate into the workbench. The `#card-N` fragment selects a case; it does not contain your edits.

The fixtures are invented, the rules are educational, and the checks apply only to this profile. No remote lookup, message delivery, file inspection, telemetry, live target or persistent storage. Edits remain on this screen unless you explicitly download an export.


## Optional: use this edition as a local Claude tool

A stdio MCP client such as Claude Desktop can start **`node /absolute/path/to/this/edition/rules.js --mcp`** (Node 22+). For example, add an entry to your client's MCP server configuration:

```json
{"mcpServers":{"fieldwork":{"command":"node","args":["/absolute/path/to/this/edition/rules.js","--mcp"]}}}
```

Use the actual local path. The one tool validates a catalog input or prepares a checked storyboard and captions. For video, paste the returned `storyboard` object into this edition's editor and render it there. The adapter only reads requests on stdin and returns data on stdout; it has no file, HTTP or shell tools. Your chosen Claude client may send the content you give it to its provider. Use invented or approved public inputs. No client or account is needed for the website or the nightly build.

## Where to start reading

`edition.json` defines the contract. `rules.js` evaluates a record independently of the answer key. `cards.js` contains the cases and their expected failed checks. `play.js`, `studio.css` and `index.html` provide the offline UI. Run **`node check.cjs`** in this folder (Node 22+) to replay the entire deck against the emitted engine.
