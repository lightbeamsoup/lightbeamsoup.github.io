# Starhaul frontier playtest

## Does industry still pay under bombardment?

Yes, in all five 21-day scenarios. Three pilots each bought three bombs at the military base in sector 4 and flew to sector 8. Their pirate flagships took turns checking for an opening every eight hours. They skipped strikes the defenses would intercept. The founder collected on a fixed schedule.

The target was a temperate planet with 1,000 settlers and level-three farms and factories. At full output it produces 72 credits every 20 minutes, or 5,184 per day. The new level-three vault holds 5,200 credits. Once-daily collection now matches three collections a day, both in peace and under attack.

The same colony without factories collected 18,144 credits. The last column shows how much of the factory income above that baseline survived. Figures exclude setup costs. The fighter line used 1,400 credits of output to build seven fighters.

| Colony and collection schedule | Peace | Under attack | Income lost | Bombs used + repairs | Factory advantage retained |
| --- | ---: | ---: | ---: | ---: | ---: |
| No defenses, hourly collection | 108,864 | 80,759 | 28,105 | 42,336 | 69% |
| Level 3 citadel, three visits daily | 108,864 | 92,869 | 15,995 | 43,232 | 82% |
| Level 3 citadel, daily collection | 108,864 | 92,869 | 15,995 | 43,232 | 82% |
| Level 3 citadel building fighters, three visits daily | 107,464 | 100,337 | 7,127 | 44,240 | 92% |
| Level 3 citadel, seven fighters and six mines, three visits daily | 108,864 | 108,864 | 0 | 0 | 100% |

Seven strikes consumed 42,000 credits of bombs and 56 turns. The 72-hour shield prevented 56 additional strikes. The remaining two bombs stayed aboard. Even the unfortified colony lost only 4,015 credits per hit on average, below the 6,000-credit purchase price.

Full defenses deterred all 63 attempts, leaving all nine bombs unused. A determined attacker could still expend a bomb to consume a mine. The test excludes ordinary treasury raids, approach costs, bounty hunting and active resupply.

Run `node starhaul-service/industry-balance.mjs` to reproduce. The scenario uses fixed starting assets and the shared game engine. The tests in `starhaul/industry.test.js` also verify intercepted strikes, ferry recovery, interrupted manufacturing and multi-day offline catch-up.

## How many roaming ships?

The 84 civilian ships move every three minutes along ordinary links. Five serve the core, 17 serve sectors 8–91 and 62 cover sectors 92–1,024. One pilot can fill each ship's cargo request per stop.

Across 30,240 one-minute samples over 21 days, all 1,024 sectors saw traffic. At most two civilian ships occupied any sector simultaneously. Average occupancy was 67.9% in the core, 19.3% in sectors 8–91 and 6.5% farther out.

Each pilot flew 756 jumps and stocked one order of each commodity when available. Every completed order used cargo bought in another sector. Daily profits deduct the cost of goods sold and exclude travel expenses and unsold inventory.

| Route | Orders with 3 pilots | Daily profit | Orders with 4 pilots | Daily profit |
| --- | ---: | ---: | ---: | ---: |
| Core shuttle | 345 | 2,326 | 351 | 2,345 |
| Regional | 94 | 667 | 94 | 674 |
| Explorer | 37 | 246 | 50 | 342 |
| Hauler | — | — | 37 | 274 |

Run `node starhaul-service/traffic-balance.mjs` to reproduce both traffic tests. The [logistics playtest](LOGISTICS.md) covers shared markets, escorts, recovery and full-chart wormhole routes.

## Research and next features

[Gary Martin’s interview with Break Into Chat](https://breakintochat.com/blog/2019/07/19/gary-martin-creator-tradewars-2002/) describes the reasons behind protected starting sectors, expensive wars, and the importance of trust and audit logs in corporations. [Gypsy’s archived player guide](https://www.thestardock.com/files/manuals/GypsysBigDummiesGuide.html) covers fighter production, player-built starports, alien traders, corporate assets, mail, probes and ship towing. The [planetary production guide](https://www.thestardock.com/files/ModernManual/05-planets-citadels-and-terraforming.md) describes fighters emerging from commodity production. Starhaul makes assembly a player-controlled share of industrial output. The bomb price, shields, mining sites and traffic schedules are Starhaul design choices.

For a small group playing at different times, I would prioritize the following.

1. **Shared logistics and dispatches.** Let a founder authorize one friend to restock mines or deliver cargo, with separate permissions for withdrawals. Record transfers and leave a note explaining what the next pilot needs to do.
2. **Probe interception.** Probes now return dated sightings along routes up to four jumps long. Consider letting planetary defenses intercept them at the edge of a fortified sector.
3. **Freight orders at player posts.** Let an owner reserve credits for a specific delivery. A friend can haul ore from a remote mine, see the payout before leaving, and complete the order while the owner is away.
