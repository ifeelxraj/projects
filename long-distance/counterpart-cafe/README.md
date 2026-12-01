# Counterpart Café

Run `npm start` in `long-distance/` with Node 22+ and visit `/counterpart-cafe/`. This is a two-person deduction game, not a food order or recipe service.

1. Pick a fictional café and a service ticket. You have the counter slip. **Copy partner’s slip** sends the kitchen version of that ticket. Use the same reachable HTTPS site on both devices.
2. Choose **one cup, one plate and one finish**. Add the three stamp numbers in your menu. Many orders fit your slip; your partner sees the same names with different stamp counts and a different total. Compare on a call or in a message. **Pencil in my possible orders** is an optional shortlist.
3. Only one order fits both slips. Choose the three items and **Ring up order**. A guess here changes nothing on the other device. Play another ticket or switch desks on one device.

No login, timer, live room, guesses in the link or stored chat. A link holds just the ticket ID and desk. Either desk is accessible on purpose; role separation is a gameplay convention, not an access control.

## Where to start reading

[Menus](counterpart_cafe_menus.mjs) and [tickets](counterpart_cafe_tickets.mjs) are the content. [Order rules](counterpart_cafe_orders.mjs) validate choices and enumerate shortlists. The Node suite in `npm test` independently enumerates all orders for every ticket, proving that both partners are needed.
