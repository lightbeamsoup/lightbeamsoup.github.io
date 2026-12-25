# Season 2 logistics playtest

**All 6,144 test flights reached a port and repaired to full hull within 22 turns of the daily reset.** Pilots get 96 turns at midnight UTC. Each jump costs one, two or three turns depending on the ship. Wormholes cost one extra turn. Flying uses no fuel. Upgrading the probe drive extends survey range from four to seven ordinary jumps.

See [Season 2 balance](SEASON2-BALANCE.md) for shared play, [player markets](MARKETS.md) for trade with passing ships and [industry](FRONTIER.md) for planetary production.

## Where are the services?

Of the 1,024 sectors, 640 start as open space, 128 are asteroid belts, 242 have ordinary trading ports, 12 have military bases and two have star docks. All six dead ends start empty. Five are clear of fixed raiders. Planets only appear when pilots found them.

| Service | Eligible sites | Maximum distance along ordinary lanes |
| --- | ---: | ---: |
| Trade and hull repair | 256 | 4 jumps |
| Military supplies | 14 | 11 jumps |
| Ship purchases, transfers and upgrades | 2 | 19 jumps |
| Asteroid mining | 128 | 6 jumps |

Haven in sector 1 always has a star dock. One of 68 distant, raider-free ports becomes the other dock when a new universe opens. The distances above use Haven as the only known dock and ignore all wormholes, so discovering the other dock can shorten the trip. Both docks sell military supplies. Every base and dock accepts ordinary trades and hull repairs.

## Can a broke pilot recover?

The test started each of the six ships in all 1,024 sectors with **one hull point, zero turns and no credits, cargo or fighters**. Every route was already charted and visited, so pilots earned no discovery or survey bonuses. The pilots waited until midnight UTC for a fresh turn allowance.

Each pilot flew to the nearest belt, mined twice two minutes apart, sold both loads at the nearest port and paid 792 credits to repair 99 hull points. They evaded raiders where necessary. The flights covered 18,318 ordinary jumps. The lowest sale proceeds were 933 credits, leaving **141 credits after repairs**. No flight used a wormhole or a friendly citadel.

This measures access to services with a known route and ordinary inventories. An occupied belt can take time to regenerate, and a warehouse filled by other pilots can require a different destination.

## How much travel do wormholes save?

With the full galaxy charted, any two sectors are **at most 20 jumps apart**, down from 37. From Haven, the farthest sector is 12 jumps away, down from 19. These are minimum jump counts. The test includes all 523,776 distinct pairs and excludes scouting and combat.

The **largest individual shortcut** is Praxis 11 (#653) ↔ Vega 13 (#786). One crossing replaces 32 ordinary jumps, saving 31 jumps (96.9%). The two sectors that set the old 37-jump record, #920 and #956, are now 16 jumps apart.

| Travel measure | Mean before → after | Pairs improved | Total saved | Longest before → after | Largest saving on one trip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fewest jumps | 18.62 → 10.70 | 380,695 (72.7%) | 42.5% | 37 → 20 | 31 jumps (96.9%) |
| 1 turn per jump | 18.62 → 11.80 | 352,909 (67.4%) | 36.6% | 37 → 22 | 30 turns (93.8%) |
| 2 turns per jump | 37.24 → 22.54 | 370,419 (70.7%) | 39.5% | 74 → 42 | 61 turns (95.3%) |
| 3 turns per jump | 55.86 → 33.25 | 378,027 (72.2%) | 40.5% | 111 → 62 | 92 turns (95.8%) |

Flight plans minimize turns. Each wormhole costs a normal jump plus one turn. Rook 15 (#920) to Beacon 15 (#941) takes 20 jumps including two crossings. That sets the maximum for each speed at 22, 42 or 62 turns. For a Swift or Revenant, the planner can select up to 21 jumps when several routes tie on turns. From #574 to #935 it selects 21 jumps with one crossing. A 19-jump route with three crossings also takes 22 turns.

### How far is the nearest entrance?

The 16 two-way wormholes connect ports 14–32 ordinary jumps apart. Each outer region has two or four entrances. The mean distance to an entrance is 3.49 ordinary jumps. Only #136 and #138, both in Meridian, require eight.

| Jumps to nearest entrance | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sectors at this distance | 32 | 104 | 163 | 203 | 218 | 184 | 95 | 23 | 2 |
| Share within this distance | 3.1% | 13.3% | 29.2% | 49.0% | 70.3% | 88.3% | 97.6% | 99.8% | 100% |

All 32 endpoints are clear of fixed raiders. Eighteen are one ordinary jump from another gate. Across the galaxy, 251 sectors host raiders. Their density ranges from 11.8% to 12.9% in calm regions and 42.6% to 48.8% in hot regions.

## Reproduce locally

Run from the repository root with Node.js 24.

```sh
node starhaul-service/logistics-balance.mjs
node starhaul-service/routes-balance.mjs
node --test starhaul/{ports,regions,courses,commerce}.test.js
```

## Historical results from Season 1

These 21-day playtests used the denser galaxy, fuel tanks, old fighter prices and fixed-price trading posts. The following figures describe the previous rules.

With live sector reports, the richest pilot finished 9.3% ahead of the poorest in a four-player galaxy and 16.3% ahead in a three-player galaxy. Both groups aimed for 12 jumps per visit over 21 days. The [earlier economy test](BALANCE.md) predates specialized markets, escorts, the larger treasury and live reports.

### How play frequency changes the outcome

Pilots shared one galaxy and played three times daily at staggered hours. Each visit had a jump target, subject to the daily 96-turn allowance. The table shows final spendable credits with live reports and a 5,200-credit vault. The last column divides the highest pilot balance by the lowest.

| Pilots | Jump target | Trader | Settler | Pirate | Patrol | High / low |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 347,413 | 428,461 | 421,933 | 379,556 | 1.23× |
| 3 | 12 | — | 1,117,966 | 1,021,438 | 1,188,283 | 1.16× |
| 4 | 12 | 1,102,490 | 1,113,618 | 1,018,688 | 1,108,233 | 1.09× |
| 4 | 24 | 800,754 | 919,368 | 789,217 | 1,123,788 | 1.42× |
| 4 | 80 | 1,043,624 | 680,904 | 612,657 | 1,098,882 | 1.79× |

The 80-jump target exhausted every pilot’s usable jumps on all 21 days. The pirate managed 381 convoy raids, down from 606 at the standard pace.

In the **previous four-pilot tests before live reports**, the 1,900-credit vault produced high-to-low ratios of 1.73×, 1.09× and 3.17× at 4, 12 and 80 jumps respectively. The 5,200-credit vault produced 1.22×, 1.09× and 1.94× in those runs. At full temperate output, that larger vault holds a full day’s 5,184 credits.

### How much did live reports help?

At 12 jumps with four pilots, the settler founded six colonies, ferried 1,022 passengers and made no scans. Reports older than ten minutes guided 308 of 738 shipments (41.7%), down from 614 of 737 (83.3%) in the previous 5,200-credit vault test. The settler finished 17,522 credits higher (+1.6%). Sales always used local prices.

The pirate relied on older reports for 370 of 395 shipments. The trader and patrol spent 478 and 624 turns scanning and used older reports for just 9 of their combined 982 shipments. Patrol claimed 44 player bounties.

The settler’s six colony sectors fit within the nine available slots. Those pilots built no mines or trading posts.

### How much ore can three mines supply?

A separate 21-day test filled nine slots with three colonies, three asteroid mines and three trading posts in distinct sectors. Each mine stores 12 ore and produces one every two hours. Emptying the mines daily yielded 756 ore. Collecting the three initial units on opening day as well brought the total to **759 ore**.

A second pilot bought every unit at 80 credits each. The owner received 60,720 credits across 66 sales and retained **45,720 credits** after the 15,000-credit cost of the six installations. The buyer earned 17,719 credits by reselling at local ports. The owner saw each sale remotely and had to return to collect. Only the owner saw the balance.

This measures the maximum output of those mines over 21 days. It assumes a buyer for every load and skips transit, fuel costs and combat. The figures exclude colony income and torpedoes. Posts can also sell cargo from other sources.

### Are escorts worth buying?

At 12 jumps per visit the pirate and patrol both finished slightly ahead with escorts. The gains were under 1% of each pilot’s final cash. Enabling escorts also changed repair timing and encounter choices.

| Pilots | Role | Fighter spending | Final credits with escorts | Without escorts | Gain |
| ---: | --- | ---: | ---: | ---: | ---: |
| 3 | Pirate | 71,750 | 1,021,438 | 1,013,452 | 7,986 |
| 3 | Patrol | 23,100 | 1,188,283 | 1,183,911 | 4,372 |
| 4 | Pirate | 71,750 | 1,018,688 | 1,010,677 | 8,011 |
| 4 | Patrol | 24,850 | 1,108,233 | 1,101,899 | 6,334 |

These simulations use a fixed map, play order and set of strategies. Pilots follow ordinary lanes, buy local exports, carry freight between stops and evade fights they cannot survive. They never force a last stand. The [industry and civilian trade tests](FRONTIER.md) measure separate activities.
