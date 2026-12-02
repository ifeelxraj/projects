# Halfway Home

A cooperative map puzzle for couples in different places. Two fictional towns share a compass, not a street plan. With Node 22+ run `npm start` inside `long-distance/`, then open `/halfway-home/`. No packages, sign-in, location or map service needed.

1. Pick a **Line** and **Route**. On a call, both people pick the same route and one chooses **Read the other map** to take Amber. Or share a screen and change maps between decisions.
2. Agree on a direction. On both devices send the same signal. A blocked courier stays still while their partner may move; the north edge is always at the top. Report coordinates rather than real locations.
3. Reach both platforms **at the same time**. Landing on just one is not a permanent docking action. The shortest-signal count is an optional challenge, not a timer or move limit.

## Where to start reading

[Signal rules](halfway_home_signals.mjs) move the two pieces. [The atlas](halfway_home_atlas.mjs) gives each [route](halfway_home_routes.mjs) a stable code. An independent search in the parent `npm test` confirms each route has a unique shortest itinerary, requires one-sided moves in **both** directions of cooperation, and is recoverable after detours. All places and maps are fictional.
