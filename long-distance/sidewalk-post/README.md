# Sidewalk Post

Give two different neighbourhoods the same short itinerary. Run Node 22+ `npm start` in `long-distance/`, then open `/sidewalk-post/`. No travel is necessary: every stop has an indoor option and a conversation cue.

1. Use the ready-made walk or choose a trail and first stop. **Start this route** starts a new postcard. Switch between the numbered stops in any order.
2. Try a prompt; add your blue stamp. **Copy partner’s walk** hands a snapshot to Gold. If both of you want to start together, send it before stamping. To combine progress, take turns stamping the **latest** postcard rather than editing two snapshots in parallel.
3. The recipient explores the same stops in their own surroundings, stamps, and sends back a new link. Compare observations by text or voice in the way you already use. When both colours have stamped every stop, the walk is complete.

No GPS, photo, audio, journal, chat or network service. URLs contain public stop IDs, two sets of stamps and the receiving seat. Links are not secret; avoid sharing personal details about people or places. There is no background delivery. Refreshing a received link reopens its original snapshot.

## Where to start reading

[The stops](sidewalk_post_stops.mjs) pair an outdoor activity with a seated alternative and a partner response. [Route and postcard rules](sidewalk_post_route.mjs) check each ID and stamp. Run `npm test` in the parent folder.
