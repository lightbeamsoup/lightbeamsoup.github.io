# Starhaul

The static client lives at `/starhaul/` on joshcodes. Guests play a separate browser-local game. Registered pilots share one persistent galaxy on the Starhaul Worker and D1 database. Account progress starts fresh and cannot be imported from a guest save.

## Local play

Use Node 24 and run `npm ci` at the repository root. Apply the local schema once, then start each server in its own terminal.

```sh
npx wrangler d1 migrations apply starhaul --config starhaul-service/wrangler.jsonc --local
npx wrangler dev --config starhaul-service/wrangler.jsonc --local --port 8787 --var LOCAL:true
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the local game](http://localhost:3000/starhaul/). The localhost client contacts the local Worker. Two browser profiles let you test shared markets and bounties with different pilots. Run `node --test starhaul/*.test.js starhaul-service/*.test.js` for game, authentication and concurrency tests.

## Deployment and state

The homepage and browser assets publish via GitHub Pages. For changes to the server or shared rules, apply any new D1 migrations and deploy the Worker before publishing the client.

```sh
npx wrangler d1 migrations apply starhaul --config starhaul-service/wrangler.jsonc --remote
npx wrangler deploy --config starhaul-service/wrangler.jsonc
```

The Worker accepts the joshcodes origins. The production binding must keep LOCAL unset. The browser stores an opaque session token. The server stores its digest, expiring sessions after 30 days. Callsigns and ranks are public in-game. Starhaul does not collect email addresses. Recovery uses personal backup codes or a code from the game owner.

Players send actions with a saved version. D1 commits the pilot and world in one conditional batch. A concurrent edit returns a conflict so the client can fetch new quotes. Bounty claims also require the wanted ship to be in the same frontier sector at commit, including when parked offline. The server uses UTC for daily turns, colony income and stock recovery.

The shared economy, colony and career records currently use a single world row, designed for small groups. Monitor D1 row size and write conflicts before scaling to a large public audience. Preserve the sector numbering, initial random seed and generation order when changing the layout. Player saves and colony locations depend on those IDs.

## Finding services and help

Choose **Upgrades** or **Supplies** in the current sector panel. A route symbol means you need to travel. You can preview prices anywhere. When the service is unavailable, select the suggested port to review a flight plan before jumping.

The **Ship** menu groups actions into five sections.

| Section | Actions |
| --- | --- |
| Overview | Refuel, repair, call a rescue tug, manage escorts, ferry colonists and check cargo |
| Upgrades | Compare current and upgraded stats, buy hold space, improve the drive or armor and install a scanner |
| Supplies | Buy fighters, mines, bombs, probes and Seed torpedoes |
| Fleet | Compare, buy, switch or reclaim ships |
| Sensors | Scan neighbors, launch probes and review wormhole entrances |

Open **Help** or press **?** while flying to search the manual. **Port directory** finds services on your own chart. The question mark on a menu opens its guide. Close the guide to resume your previous screen. The title screen's **Flight manual** works before login.

## Ports and supplies

Open **Ship** for directions to the nearest known service. Haven in sector 1 offers every service. All ports trade cargo, sell fuel at 5 credits per unit and repair hulls at 8 credits per point. Asteroid belts have no port.

- **Shipyards** sell ships and handle transfers, flagship claims and upgrades. Each hull plating level adds 2 armor against raiders, with a minimum of 5 damage before escorts. A reusable scanner costs 4,000 credits.
- **Military bases** sell fighters for 350 credits each, mines for 40, bombs for 6,000, probes for 250 and Seed torpedoes for 3,500. Each ship can carry 12 mines, 3 bombs and 8 probes. Fighter capacity varies by hull.

Below one jump of fuel, use **Rescue** in a belt or at a port where you cannot afford a full tank. The tug supplies exactly the shortfall at 5 credits per unit plus a 100-credit fee in belts, capped at your available credits. Even a broke pilot can escape. Each jump still costs turns, which reset at midnight UTC.

The [logistics playtest](LOGISTICS.md) covers all 1,024 starting sectors, every ship and drive level, and three weeks of shared play with three or four pilots.

## Markets and freight

Every port produces two of the four commodities and accepts deliveries of all four until its warehouse is full. Imported stock is for local consumption. The same rules apply to dated prices. Select a missing commodity to see charted suppliers and reports. At each stop, NPCs and freight agents ask for cargo unavailable at the public market. Belts request provisions or chips. Player-run trading posts can supply local shortages.

## Regions and wormholes

The seven core sectors are safe. The inner frontier has moderate risk. Eight outer regions have different concentrations of raiders. The three hot regions have more encounters, 6 more incoming damage and 250 extra credits per victory. Existing defenses and sector numbers are unchanged.

Sixteen bidirectional wormholes connect distant ports. In Axiom, sector 8, use **Cross** to reach sector 588. The crossing costs one jump of fuel and one additional turn. After both ends are charted, the flight planner includes shortcuts in the fastest route and shows crossings before departure. Ordinary jumps, probes, scanners and civilian schedules still use ordinary lanes. **Ship** lists charted entrances.

## Fighter escorts and recovery

Escorts start off. Enable them in **Ship**, **Ranks** or a raider encounter. Against raiders, armor and plating reduce the hit first. Escorts then block up to 3 damage per fighter, leaving at least 1 point of hull damage. Escorts also screen the attacker during convoy raids and bounty hunts. A fighter is lost for every 50 damage blocked. Wear persists through transfers. Excess fighters move into reserve on smaller ships. Load them at a shipyard or switch to a larger ship.

| Ship | Fighter bays | Maximum launched |
| --- | ---: | ---: |
| Kestrel | 12 | 3 |
| Swift | 16 | 4 |
| Bison | 14 | 4 |
| Specter | 24 | 6 |
| Aurora | 36 | 9 |
| Revenant | 30 | 8 |

If the forecast is lethal, a raider encounter offers a **Last stand** with separate confirmation. It costs 3 turns. The server gives a 50% chance of victory with 1 hull remaining. On defeat, freight is lost, passengers evacuate, and a full Kestrel awaits at Haven. Credits, colonies, remaining equipment, ranks, charts and spent turns persist. A shipyard can return the lost hull to the hangar for 15% of its price or 12,000 credits for an earned flagship. The starter replacement is free. Offline captures never destroy a ship.

## Survey reports

Your location and up to nine sectors with your own colonies, asteroid mines or trading posts report live every 15 seconds while the game is visible. Each distinct sector takes one slot. The first nine connect automatically. On older saves, available slots fill in sector number order. To switch, visit an uncovered holding and open **Planets → Live sectors** or **Ship → Sensors → Live sectors**. Choose **Replace** beside a connected sector and confirm. The old sector retains a private snapshot. No turns or credits are charged. The game continues to require a visit to load cargo, collect income or attack.

Only the pilot who owns a holding receives its live feed. Trading post proceeds are private to the operator, including in sectors monitored by multiple owners. A corporation or alliance can still see normal dated observations under its existing sharing rules. In other sectors, prices, pilots, raiders, traffic, colonies and outposts show the latest observation with its source and age. Check the date before buying cargo or pursuing a bounty. **Ranks** lists online callsigns and last sightings.

A scanner checks every neighboring sector. A single-use probe surveys a route up to four jumps away. Launch either from **Ship** or the map for one turn. Scouting adds routes to your chart. Only an actual visit earns survey credits.

## Pilot recovery

Apply migration `0003.sql` before deploying this Worker. It adds a table for recovery code digests and leaves existing pilots, sessions and game state untouched.

- At registration and after each successful reset, save the five personal backup codes in a password manager. They appear once. A single code lets someone set a new password, so keep the entire set private.
- Existing players who know their password can select their callsign, open **Backup codes** and confirm the password to generate a new set. Generating a set retires all earlier personal codes.
- If locked out, choose **Log in → Forgot password?**. If still signed in, select your callsign and **Reset password**. Enter one code and a new password, save the replacement codes and log in again. Resetting signs that pilot out on all devices and retires all previous codes. Game progress stays intact.
- Without a backup code, ask the owner privately. The owner should verify the person through a trusted channel outside the game. A callsign alone is public information. In the [owner console](https://www.joshcodes.ai/starhaul/control/), use **Pilot account recovery**, confirm the callsign and select **Issue code**. The owner can also issue a code for their own pilot. Deliver only the temporary code, never the owner key. Avoid posting it on the BBS.
- Each owner-issued code expires after 15 minutes. Issuing another replaces the earlier temporary code for that callsign. **Clear display** hides it. **Revoke code** invalidates it. Issuing or revoking alone does not change the password or sign anyone out.

The Worker checks the code, replaces the verifier, revokes sessions and rotates codes in a single conditional D1 batch. Codes never go in game logs, world saves or season archives. The universe reset is unrelated to login recovery.

## Corporations and the BBS

From **BBS → Manage**, registered pilots can create a corporation or accept an invitation. A leader can invite pilots by callsign, transfer leadership and offer or accept alliances. A galaxy supports 32 corporations with up to 16 members and 8 direct allies each. The public board, corporation boards, bilateral alliance boards and private pilot mail share a rolling archive of 200 messages. Replies stay within the thread’s audience. Ending an alliance deletes that pair’s board. Disbanding deletes the corporation’s boards. Messages are plain text, up to 360 characters plus a 60-character subject, with a three-second posting interval.

Corporation members automatically exchange reports on sectors they both know. Full atlas sharing is optional. Enable **Share my map** to publish your own chart and observations, including scouted sectors, to your corporation and its direct allies. You can route through shared sectors while you have access. Visit or scout them yourself to keep them. Pilots cannot pass along charts they received from others.

Members and direct allies can fund construction and deploy defenses from their own ships. The founder receives reports in **Log**. Only founders can collect income, load provisions, recall defenses or change fighter production. Allies cannot raid, bombard or hunt each other.

## Seed torpedoes and farms

Each frontier sector beyond the seven core sectors has five independent planetary orbits. There is no personal cap on planet ownership. In **Planets**, spend one Seed torpedo to found a colony with 100 settlers. Select a planet by name to visit, build or collect. Each has its own owner, treasury, defenses and fuel reserve.

The galaxy rolls a planet’s class from its orbit and a private world seed. Older planets without a class default to Class M. Use **Replay formation** to watch the launch again for free.

| Class | Chance | Hours per provision per farm | Storage | Specialization |
| --- | ---: | ---: | ---: | --- |
| M · Temperate | 35% | 4 | 18 | Original growth, industry and treasury |
| G · Garden | 20% | 2 | 24 | Highest food production |
| F · Forge | 18% | 8 | 12 | A working factory adds 1 credit per 100 residents per cycle |
| O · Ocean | 15% | 3 | 18 | Each farm adds one extra settler per cycle |
| I · Glacial | 12% | 8 | 30 | An extra 250 credits of treasury capacity |

Farms produce provisions while pilots are offline, up to local storage capacity. Bombardment halves farm production during the disruption. Founders can load available provisions up to their cargo limit and use them to trade, build farms or settle other planets.

## Frontier industry

See the [frontier playtest and research notes](FRONTIER.md) for balance results and future ideas. Planet owners can enable fighter production once they build a factory. A fighter costs 200 credits of output. A full garrison pauses the line until space opens up.

Only colonies with at least 250 settlers and a factory can be bombarded. Launching consumes one bomb and eight turns and damages the attacker’s hull, even on interception. A hit can displace up to 20% of settlers and halve production for up to 108 cycles. Every launch grants the colony 72 hours of protection against bombardment and six hours of protection against raids. Normal growth, provisions and ferry deliveries can replace displaced settlers. Facilities and ownership survive.

Each pilot can operate up to three asteroid mines and three trading posts independently. Each sector supports one outpost. Frontier belts support asteroid mines and frontier ports support trading posts. Mine inventory and civilian ship locations advance from the server clock. Player listings and cash balances persist in the shared world. Each civilian ship accepts a single sale per stop. These features require no migration or reset.

## Planet defenses and reserves

At level three the treasury holds 5,200 credits, enough for a day of production on a fully developed temperate world. Each citadel level adds room for 100 fuel. Founders, corporation members and direct allies can deposit up to 25 fuel at a time while keeping at least 10 aboard. They can draw from the reserve until their tank fills or the reserve runs dry. Friendly citadels also repair hulls for 4 credits per point.

In orbit, select **Planets**, visit your colony and choose **Manage defenses**. Deploy fighters and mines from your ship. Recalling unused units requires room aboard and returns the units to your ship. Fighters and citadels stay on duty even when the founder logs out. One mine fires if the permanent defense would let an attack through. The server rejects a changed forecast before spending turns or equipment.

The six-hour raid shield, treasury and mine inventory persist together on the planet. The last 20 battle reports per founder live in the shared world and are returned only to that founder. Older colonies use their saved citadel level and begin with no fighters or mines. This update requires no migration or reset.

Run `node --test starhaul/defenses.test.js starhaul-service/worker.test.js` for the 21-day raid scenario, a founder logging out and back in, and concurrent raids and collections.

## Owner console

Open `/starhaul/control/` and paste the private owner key. It stays in memory until the page closes or you lock the console. Keep the key outside source control and share only the game URL with other pilots. To rotate a lost key, generate 32 secure random bytes encoded as 64 lowercase hexadecimal characters. In D1, replace the digest on row 1 of the control table with the lowercase SHA-256 hex digest of that ASCII key without a trailing newline. Only the digest belongs in D1.

Reset only when the group has agreed to a fresh session. Check the summary, choose **Review reset**, check the agreement box, type the displayed session-specific phrase, then select **Archive and reset**. The server atomically saves the previous world in `season_archive` and the ships and charts in `pilot_archive`, with no password or session tokens. It advances the session number, preserves accounts and invalidates pending actions against old saves. The archive list is read-only. There is no automatic reset or one-click restore.
