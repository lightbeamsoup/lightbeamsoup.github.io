# Starhaul logistics playtest

The current 21-day run includes specialized ports, dated market reports and on-board supplies. The earlier [economy playtest](BALANCE.md) records the rules before these changes.

## Can a pilot run out of ways to travel?

All 24,576 test flights recovered. They cover every starting sector, six ships and all four drive levels. Each pilot started with one hull point, no credits, an empty hold and tank, and no turns left. A rescue supplied exactly one jump of fuel. The pilot still had to wait for midnight UTC to move. All sectors on the route counted as previously visited, so there were no survey payouts.

Each pilot flew to the nearest belt, mined twice with a two-minute wait, took the cargo to the closest port, sold it and bought a full tank. Hostile encounters required evasion before mining or selling. The longest recovery cost 21 of 96 daily turns. The lowest balance after refueling was 407 credits. These routes assume a known chart, regenerating belts and ordinary port inventory. Another pilot can temporarily exhaust a belt or fill a port's storage.

| Service | Sites including Haven | Furthest distance |
| --- | ---: | ---: |
| Trade, repair and fuel | 791 | 2 jumps |
| Ship purchases, transfers and upgrades | 174 | 5 jumps |
| Military supplies | 177 | 4 jumps |
| Mining | 233 | 6 jumps |

Sector 152 is the only belt two jumps from a port. A second emergency delivery becomes available after spending the first jump's fuel. The tug charges 5 credits per missing fuel unit plus a 100-credit dispatch fee in a belt, capped at the pilot's available credits. Docked pilots who can afford a full refill must buy it.

## Three weeks in a shared galaxy

Pilots played three times a day at staggered hours. The target below is jumps per visit. A pilot could stop sooner when turns ran out. All figures are final spendable credits.

| Pilots | Target | Trader | Settler | Pirate | Patrol | Highest / lowest |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 471,959 | 527,906 | 585,799 | 516,537 | 1.24 |
| 3 | 12 | — | 1,595,542 | 1,290,096 | 1,443,595 | 1.24 |
| 4 | 12 | 1,521,533 | 1,591,445 | 1,288,946 | 1,414,493 | 1.23 |
| 4 | 24 | 1,575,056 | 1,185,287 | 1,205,449 | 1,485,701 | 1.33 |
| 4 | 80 | 1,555,185 | 740,004 | 977,405 | 1,500,524 | 2.10 |

The 80-jump stress run shows the largest imbalance. Spending turns early makes it harder to return for colony income. At 12 jumps per visit, the richest pilot finished about 23% ahead of the poorest. None needed emergency fuel with a three-jump reserve. The settler founded six colonies and landed 402 passengers. Patrol claimed 42 bounties using sensor sightings and confirmation in the target's sector.

In that four-pilot run, the trader and patrol bought scanners and spent 508 and 613 turns scanning respectively. Only six of their combined 1,015 shipments relied on reports older than ten minutes. The settler used older reports for 563 of 688 shipments and the pirate for 364 of 385. All sales settled at the live local price. These are scripted strategies on a fixed map. Differences in results reflect route and career choices as well as scanner use.

The [industry test](FRONTIER.md) now loads fighters, mines and bombs at the military base in sector 4 before the ships travel to sector 8. Each pirate can carry three bombs. Reported attack expenses include repairs and ordnance consumed. Unused bombs stay aboard. The traffic test uses the same fuel restrictions and executes exchanges through the shared game engine.

## Reproduce locally

Run from the repository root with Node.js 24. The three arguments to the economy test select days, jump target and pilot count.

```sh
node starhaul-service/logistics-balance.mjs
node starhaul-service/balance.mjs 21 12 4
node starhaul-service/balance.mjs 21 12 3
node starhaul-service/industry-balance.mjs
node starhaul-service/traffic-balance.mjs
```
