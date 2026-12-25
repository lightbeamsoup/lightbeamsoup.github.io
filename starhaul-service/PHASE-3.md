# Phase 3 discussion · Shipping lanes and piracy

**Proposal only.** Season 2 already has NPC purchases, supply limits, mines, player prices and live reports. Automated freighters, trade routes and ambush orders below remain open for discussion.

## The first route

Imagine logging in to find this report.

> **Osprey → Eastwatch** · Run 14
>
> The Mule loaded six iron ore. A crew intercepted it near the edge of Gallows Reach. Four escorts drove them off at the cost of one fighter. All six units reached Eastwatch. Five have sold for 475 cr. One remains listed. Freight and replacement costs came to 80 cr.

You could spend another fighter to keep the route short, send tomorrow’s shipment around the ambush sector, move the post closer to the mine, or ask someone on the BBS to hunt the pirate. The report gives you a reason to log back in even when nobody else is online.

### Route card

1. Buy a freighter at a star dock. Start with one route and a single ship per pilot.
2. Select an owned origin and destination on the chart. Start with mine → post and colony → post deliveries. A freighter moves existing goods. The mine produces ore, a farm produces food, and a market sale happens later.
3. Choose one commodity, quantity threshold, origin reserve and destination limit. Default to half a mine’s daily output, six ore every twelve hours. Reserve storage at the destination before loading.
4. Pick **Fastest**, **Avoid reported danger**, or a saved sequence of waypoints. Use only personally known sectors. Show both legs, crossing surcharge, cargo risk, total credits and estimated arrival before signing.
5. Assign fighters from the ship or an owned garrison. Assigned fighters are unavailable elsewhere. Choose **Evade**, **Hold course** or **Surrender cargo**. Set a minimum escort strength and a spending ceiling.
6. Pay for a trial run or repeat at 8, 12 or 24 hour intervals. Pause on insufficient stock, full destination, failed funding, missing escorts or serious damage. Show the reason and suggested remedy.

**Map** · A dashed line previews the round trip. An animated freighter moves along each known leg. The owner sees an ETA and current load. Corporation members see a route only if the owner shares it. A rival sees a passing contact through a visit, probe or monitored sector, then a time-stamped last sighting. No new permanent coverage slots or free mapping.

### First numbers to test

| Ship | Hold | Escorts | Price | Intended use |
| --- | ---: | ---: | ---: | --- |
| Mule | 12 | 6 | 8,000 cr | One full mine pickup |
| Caravan | 24 | 12 | 18,000 cr | Multi-stop loops after the pilot test |
| Atlas | 40 | 24 | 36,000 cr | Bulk cargo for a large post or corporation |

A starting trial would charge five credits per ordinary hop in both directions, double for a wormhole, with a ten-credit dispatch fee. Travel takes ten minutes per hop, including the empty return. Use a separate operating budget and no catch-up departures while the ship is away. Routes remain limited by cargo, time, storage and risk.

For a three-hop route, dispatch and six hops cost 40 cr. Six ore sold at 95 cr earn 570 cr gross. Two trips a day with full sales and no losses take about eight days to recover an 8,000-credit Mule. A lost fighter costs another 40 cr. If NPCs refuse the price, the post fills and the route pauses. This example excludes mine and post construction, escort purchases, travel to collect cash and manual trading opportunities forgone. The existing 60-day [market test](MARKETS.md) is the baseline for measuring the value of saved pilot turns.

## Piracy while pilots sleep

**Set a stakeout.** A pirate must visit a frontier sector, spend four turns, commit fighters and reserve cargo space in a raiding craft. A six-hour order targets the first eligible laden convoy. One active order per pilot. Exclude the seven core sectors, protected arrivals, allies and corporation members. NPC freight gives pirates other targets on quiet days.

**Resolve one encounter.** Apply the same fighter ratings and casualty rules that captains learned in Season 2. Evading burns time and risks a smaller loss. Holding course risks more fighters to keep the shipment intact. Surrendering concedes a share and preserves the ship. A raid can take at most one third of the load, limited by free raider cargo space. Stolen goods go into a pickup cache. The pirate must retrieve and fence them. There is no duplicate NPC raid cash award.

**Protect the losing player.** One damaging encounter per outbound trip. A successful player theft protects the owner's entire fleet from other player ambushes for 24 hours. A damaged freighter withdraws to the origin for repair and waits for manual orders. No automatic ship replacement, no draining the pilot’s wallet and no homeworld coordinates in the combat report.

**Make the chase worthwhile.** Attempts carry infamy and a bounty. A repelled attack awards patrol credit once. A surviving witness reports the pirate’s callsign and the sector to the victim. A hunter still has to locate the target. Disbanding a corporation, changing a route or replacing a ship cannot erase protection timers.

## Consistency and reporting

- A run has a season, route, departure number and explicit state. Reserve cargo, space, payment and escorts together. Resolve each departure, interception, arrival and sale once, even when two users refresh simultaneously.
- Advance events in UTC order. A ship cannot intercept a convoy which passed before the stakeout was set. Settle a price edit only after earlier NPC visits. Bound catch-up after a long absence and show the last processed time.
- One manifest tracks loaded, stolen, returned, delivered, listed and sold units. Only completed sales credit a treasury. Keep player transfers separate from fresh NPC spending.
- Aggregate routine receipts into an overnight log. Keep losses, stalled routes and distress calls until acknowledged. Let pilots deliberately publish a redacted summary to the BBS.
- Archive routes with the season. A new season cancels inherited schedules and removes outstanding commitments.

## Rollout and decision points

| Test | What would justify expanding |
| --- | --- |
| One Mule, owned routes only | Correct stock and credits under simultaneous pickups, full posts and 72 offline hours. No repeated sales or cargo loss. |
| Add NPC threats and escorts | A protected short route repays its hull within 7–21 active days at competitive prices. Safe routes earn less per turn saved than skilled manual trading. |
| Add one player stakeout | A victim can recover without another player’s help. A single pilot cannot close a region or repeatedly hit the same player overnight. |
| Add more ships and customers | In 60-day three- and four-pilot runs, repeat with day-15 career switches, one absent player, a coordinated pair and a pirate. Measure net income, colony growth, theft, fighter losses and concentrated ownership. |

**My recommendation for the first playtest** is one Mule per pilot, owned endpoints, a six-hour stakeout and recoverable damage. Decide after seeing the reports whether hunts need richer rewards, whether allies can offer paid escorts, and whether the second route should require a developed citadel. Later options include funded buy orders, shared freight contracts, insurance deductibles and BBS dispatches about shortages. Each would change who can profit from the route, so add them one at a time.
