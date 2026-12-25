# Starhaul logistics playtest

Over 21 days at 12 jumps per visit, the richest pilot finished 9% ahead of the poorest in a four-player galaxy and 16% ahead in a three-player galaxy. At a much faster pace the gap widened. The [earlier economy test](BALANCE.md) predates specialized markets, escorts and the larger treasury.

## How play frequency changes the outcome

Pilots shared one galaxy and played three times daily at staggered hours. Each visit had a jump target, subject to the daily 96-turn allowance. The four role columns show final spendable credits with the 5,200-credit vault. The last two columns compare the highest and lowest balances under the same market scarcity rules.

| Pilots | Jump target | Trader | Settler | Pirate | Patrol | 1,900 vault | 5,200 vault |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 347,413 | 422,361 | 421,933 | 379,556 | 1.73× | 1.22× |
| 3 | 12 | — | 1,099,271 | 1,021,438 | 1,188,283 | — | 1.16× |
| 4 | 12 | 1,102,490 | 1,096,096 | 1,018,688 | 1,108,233 | 1.09× | 1.09× |
| 4 | 24 | 800,754 | 925,356 | 789,217 | 1,123,788 | — | 1.42× |
| 4 | 80 | 1,054,468 | 674,872 | 627,258 | 1,215,803 | 3.17× | 1.94× |

The old level-three citadel filled in nine hours at full temperate output. Short visits can leave a settler several sessions away from a colony. Long visits can use up the day's turns before the next collection. The 5,200-credit vault holds a full day's 5,184 credits. The change narrowed the gap at both extremes while leaving the 12-jump ratio unchanged. In the 80-jump stress test every pilot ran out of usable jumps all 21 days. The pirate managed 381 convoy raids, down from 606 at the standard pace.

At 12 jumps with four pilots, the settler founded six colonies and ferried 1,022 passengers. Patrol claimed 44 bounties. The trader and patrol spent 478 and 624 turns scanning. Only 9 of their 982 shipments used reports older than ten minutes. The settler and pirate used older reports for 984 of 1,132 shipments. Sales always used local prices.

## Are escorts worth buying?

The pirate spent 71,750 credits on fighters and finished 8,011 credits ahead of the same script with escorts disabled. Patrol spent 24,850 and finished 6,334 ahead. Both gains were under 1% of final cash. The pilot scripts also changed repair timing and encounter choices, so the difference includes more than avoided damage.

These simulations use a fixed map, play order and set of strategies. Pilots follow ordinary lanes, buy local exports, carry freight between stops and evade fights they cannot survive. They never force a last stand. The [industry and civilian trade tests](FRONTIER.md) measure separate activities.

## How much travel do wormholes save?

On a full chart, 16 two-way wormholes connect ports 14–32 ordinary jumps apart. The route test compares all 523,776 distinct sector pairs. A crossing costs one extra turn over the ship's regular jump. These costs exclude scouting, refueling stops and combat.

| Turns per jump | Mean ordinary turns | Mean with wormholes | Pairs faster | Turns saved | Longest trip in turns |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 18.62 | 11.80 | 67.4% | 36.6% | 37 → 22 |
| 2 | 37.24 | 22.54 | 70.7% | 39.5% | 74 → 42 |
| 3 | 55.86 | 33.25 | 72.2% | 40.5% | 111 → 62 |

All 32 endpoints are clear of fixed raiders. Eighteen are one ordinary jump from another gate. Across the galaxy, 251 sectors host raiders. Their density ranges from 11.8% to 12.9% in calm regions and 42.6% to 48.8% in hot regions.

## Can a broke pilot recover?

All 24,576 flights recovered across 1,024 starting sectors, six ships and four drive levels. Each pilot began with one hull point, no credits, cargo, fuel or turns, and a previously visited route with no survey payouts. A tug supplied one jump of fuel. The pilot still had to wait for midnight UTC to move.

Pilots flew to the nearest belt, mined twice two minutes apart, sold the cargo at the nearest port and bought a full tank. The longest recovery took 21 turns. The smallest remaining balance was 433 credits. The test assumes a known route, regenerating belts and ordinary inventories. Other players can temporarily exhaust a belt or fill a port's storage.

| Service | Sites including Haven where applicable | Furthest by ordinary links |
| --- | ---: | ---: |
| Trade, repair and fuel | 791 | 2 jumps |
| Ship purchases, transfers and upgrades | 174 | 5 jumps |
| Military supplies | 177 | 4 jumps |
| Mining | 233 | 6 jumps |

Sector 152 is the only belt two jumps from a port. A second tug can deliver fuel after the first jump. Emergency fuel costs 5 credits per missing unit plus a 100-credit dispatch fee in belts, capped at available credits. Docked pilots who can afford a full refill must buy it.

## Reproduce locally

Run from the repository root with Node.js 24. The economy arguments select days, jump target and pilot count. Substitute 4, 24 or 80 for the standard target of 12 to compare schedules. The current engine uses the 5,200-credit vault.

```sh
node starhaul-service/balance.mjs 21 12 4
node starhaul-service/balance.mjs 21 12 3
ESCORTS=off node starhaul-service/balance.mjs 21 12 4
node starhaul-service/routes-balance.mjs
node starhaul-service/logistics-balance.mjs
```
