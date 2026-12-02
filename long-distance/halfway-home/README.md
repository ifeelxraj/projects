# Halfway Home

A cooperative map puzzle for couples in different places. Two fictional towns share a compass, not a street plan. With Node 22+ run `npm start` inside `long-distance/`, then open `/halfway-home/`. No packages, sign-in, location or map service needed.

1. Pick a **Line** and **Route**. On a call, both people pick the same route and one chooses **Read the other map** to take Amber. Or share a screen and change maps between decisions.
2. Agree on a direction. On both devices send the same signal. A blocked courier stays still while their partner may move; the north edge is always at the top. Report coordinates rather than real locations.
3. Reach both platforms **at the same time**. Landing on just one is not a permanent docking action. The shortest-signal count is an optional challenge, not a timer or move limit.

**Keyboard:** tab to the map and press an arrow once to send one signal. Arrows elsewhere still select options or scroll normally. The direction buttons also work with Tab and Enter. Coordinates, symbols, borders and the live dispatch report distinguish positions without relying on colour.

**Undo** restores both squares from before the last local signal, even if only one courier moved. Up to 32 local moves can be undone; the last eight are displayed. Swapping seats, starting a route or receiving a ticket clears that history.

**Stuck?** Ask for one signal. The dispatcher finds a shortest route from your *current* pair of squares, including after a detour; it does not reset or move a courier.

**Meet by code:** the atlas has 12 lines of 24 routes. Filter by shortest-signal budget, or read out a code like `orchard-01`. Your partner can enter `Orchard 1` under **Know the route code?**. Opening a code starts fresh; opening a ticket carries the positions.

**Hours apart?** Choose **Copy partner’s ticket** after your turn. It includes only the public route ID, two courier positions and the receiving seat. The link is a snapshot, not a room: open the newest ticket, play and send a new one back. It contains no real location, name, move history or private notes. Refreshing an incoming ticket restores its original turn. You can read both maps intentionally; seats are not an access control.

**Pocket passport:** after both couriers arrive, explicitly choose **Stamp this arrival** to keep just the route ID in this browser. Receiving a ticket never automatically writes a stamp. Progress counters are per-device and per-line, not a shared leaderboard. **Erase passport** asks before deleting the local collection. If storage is blocked the puzzle and ticket desk still work.

### Try one dispatch before your first date

Open **Orchard 1** (Cider Steps ↔ Quince Gate). Indigo starts at D1 and needs D4; Amber starts at C4 and needs D2. Send **South**. Indigo can now report D2, but Amber is still at C4. This is not a connection error: the southern edge stopped only Amber. Copy the ticket; the recipient should see the Amber map at C4. Continue together, or reveal the sample itinerary below.

<details><summary>Orchard 1 dispatch sheet (spoiler)</summary>

South → West → South → South → East → North → North. After East, Indigo is on D4 but Amber is not home yet. The blocked north street on Indigo’s map is useful now: Amber can move north twice without taking Indigo off the platform. The [executable first dispatch](../examples/halfway_home_dispatch_demo.mjs) replays the same handoffs in `npm run demo`.

</details>

## Where to start reading

[Signal rules](halfway_home_signals.mjs) move the two pieces. [The atlas](halfway_home_atlas.mjs) gives each [route](halfway_home_routes.mjs) a stable code. An independent search in the parent `npm test` confirms each route has a unique shortest itinerary, requires one-sided moves in **both** directions of cooperation, and is recoverable after detours. All places and maps are fictional.
