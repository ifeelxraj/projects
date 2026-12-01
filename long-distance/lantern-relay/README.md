# Lantern Relay

Run `npm start` inside `long-distance/` with Node 22+ and open `/lantern-relay/`. Each constellation needs both seats. The 12 switches are split in a checkerboard: Moon has six, Sun has six. Each switch toggles the lamps named in its label. Match the target sky, not just the number of lit lamps.

1. Pick a chart. Moon begins. Open **Which lamps do my switches change?** to read the full wiring without hovering. Try a switch, undo your last flip on this device, compare the two skies or ask for a clue. Undo history is not mailed to the other seat.
2. Use **Copy the other seat’s turn** and send the link. Your partner opens it on the same reachable Between Us host, plays Sun, and sends you a new link. Use the most recent pass rather than opening an older one.
3. On a call, one person can operate the board and **Change seat here**. There is no race, countdown or sign-in.

No live synchronization or browser notebook. Refreshing a pass restores the received snapshot. The link includes only a version, a chart ID, the switch mask and the receiving role. Anyone holding it can play both sides. The hint is an aid, not a secret answer service.

## Where to start reading

[Switches and passes](lantern_relay_table.mjs) implement the moves and hints. The [portable chart atlas](lantern_relay_atlas.mjs) projects the December 1 nightly switchboard into the laptop site; the standalone edition remains playable separately. Use `npm test` in the parent folder to replay the two-seat rules.
