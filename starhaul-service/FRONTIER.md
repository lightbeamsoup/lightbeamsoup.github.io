# Starhaul frontier playtest

## Does industry still pay under bombardment?

Yes. Even with no orbital defenses, a founder kept **69% of the extra income from factories** over 60 days of attacks. With a level-three citadel and automatic fighter production the founder kept **93%**.

Three pilots in Revenants took turns checking for an opening every eight hours. They bought bombs at the military base in sector 4, flew to sector 8 and returned for more bombs when needed. The target was a temperate planet with 1,000 settlers, level-three farms and three factories. At full output it produces 72 credits every 20 minutes, or 5,184 per day. The level-three vault holds 5,200 credits, enough for a full day.

The comparison colony without factories collected 51,840 credits. The last column measures how much of each colony’s peacetime income above that baseline survived. All figures are credits except the last column. The fighter line diverted 875 credits to build and deploy 35 fighters, which would have cost 1,400 credits at a military base.

| Colony and collection schedule | Peace | Under attack | Income lost | Bombs used + repairs | Factory advantage retained |
| --- | ---: | ---: | ---: | ---: | ---: |
| No defenses, hourly | 311,040 | 230,740 | 80,300 | 120,960 | 69% |
| Level 3 citadel, three visits daily | 311,040 | 265,340 | 45,700 | 123,520 | 82% |
| Level 3 citadel, daily | 311,040 | 265,340 | 45,700 | 123,520 | 82% |
| Level 3 citadel building fighters, three visits daily | 310,165 | 292,547 | 17,618 | 126,712 | 93% |
| Level 3 citadel, 35 fighters and six mines, attacks deterred | 311,040 | 311,040 | 0 | 0 | 100% |
| Same defenses, attackers deliberately deplete the mines | 311,040 | 299,742 | 11,298 | 127,456 | 96% |

Twenty strikes consumed 120,000 credits of bombs and 160 turns. Five resupply trips cost another ten turns. The 72-hour shield blocked 160 additional launches. The unfortified colony lost an average of 4,015 credits per hit, below the 6,000-credit purchase price.

Pilots who skipped fully intercepted strikes passed up all 180 opportunities against the fully defended colony. In the last scenario they attacked anyway. The first six strikes used up the six mines. The remaining 14 strikes each disrupted production by 807 credits on average. The founder never replenished the minefield.

Run `node starhaul-service/industry-balance.mjs 60` to reproduce. Use `30` for a one-month check. Both lengths showed the same 69%, 82% and 93% results for the first four rows. The simulation uses the shared game engine with fixed starting assets and excludes initial construction, initial approach, unsold inventory, ordinary treasury raids and bounty hunting. Only consumed bombs and repair bills count toward the pilots’ expense. The tests in `starhaul/industry.test.js` also verify intercepted strikes, ferry recovery, interrupted manufacturing and multi-day offline catch-up.

## How many roaming ships?

The 84 civilian ships move every three minutes along ordinary links. Five serve the core, 17 serve sectors 8–91 and 62 cover sectors 92–1,024. Each stop supports one order. A ship first checks a trading post on arrival. Pilots can fill orders that remain open.

Across 86,400 one-minute samples over 60 days, all 1,024 sectors saw traffic. At most two civilian ships occupied any one sector. Average occupancy was 67.9% in the core, 19.3% in sectors 8–91 and 6.5% farther out.

The [market playtest](MARKETS.md) compares direct orders for three and four pilots, along with 60 days of offline post sales at four prices across nine locations. Run `node starhaul-service/traffic-balance.mjs 60` for the traffic test.

## Research and next features

[Gary Martin’s interview with Break Into Chat](https://breakintochat.com/blog/2019/07/19/gary-martin-creator-tradewars-2002/) describes the reasons behind protected starting sectors, expensive wars, and the importance of trust and audit logs in corporations. [Gypsy’s archived player guide](https://www.thestardock.com/files/manuals/GypsysBigDummiesGuide.html) covers fighter production, player-built starports, alien traders, corporate assets, mail, probes and ship towing. The [planetary production guide](https://www.thestardock.com/files/ModernManual/05-planets-citadels-and-terraforming.md) describes fighters emerging from commodity production. Starhaul makes assembly a player-controlled share of industrial output. The bomb price, shields, mining sites and traffic schedules are Starhaul design choices.

For a small group playing at different times, I would prioritize the following.

1. **Shared logistics and dispatches.** Let a founder authorize one friend to restock mines or deliver cargo, with separate permissions for withdrawals. Record transfers and leave a note explaining what the next pilot needs to do.
2. **Probe interception.** Probes now return dated sightings along routes up to four jumps long. Consider letting planetary defenses intercept them at the edge of a fortified sector.
3. **Freight orders at player posts.** Let an owner reserve credits for a specific delivery. A friend can haul ore from a remote mine, see the payout before leaving, and complete the order while the owner is away.
