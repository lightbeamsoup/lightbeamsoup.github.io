# Starhaul season 2 playtest

**Six colonies paid for themselves on day 12.** After 60 days at the standard pace, the settler had 25.6% more spendable cash than the trader. With the same pilots and a higher jump target, the trader won. A pilot who traded for two weeks before founding colonies finished within 1.5% of the original settler.

## Careers over 30 and 60 days

Each pilot played three sessions a day. The standard target was 12 jumps per session within 96 daily turns, with sessions starting one hour apart. Each run used a fresh shared galaxy. The three-pilot run omitted Jade.

| Pilots | Day | Jade · trade | Sol · settlement | Vex · piracy | Lynx · patrol |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 30 | 1,135,490 | 1,319,345 | 1,176,195 | 1,006,319 |
| 4 | 60 | 2,340,572 | 2,938,874 | 2,342,473 | 2,085,670 |
| 3 | 30 | — | 1,311,800 | 1,176,745 | 1,001,190 |
| 3 | 60 | — | 2,902,970 | 2,343,023 | 2,010,629 |

In the four-pilot run the trader and pirate finished just 1,901 credits apart. The patrol collected 109 player bounties and defeated 629 raiders, earning the Aurora on day 8. Lynx finished 10.9% behind Jade. Vex stayed on the convoy circuit in the starter ship even after earning enough infamy for a flagship. The pirate script never returned to a star dock.

These numbers include trade, contracts, surveys, combat, equipment purchases and cash collected from colonies. The scripts use ordinary jumps, repair when docked and buy only at eligible facilities. The trader and patrol scan. Everyone starts with 20 fighters on Auto. The patrol and pirate restock when passing a supply point. Patrols pursue known sightings. A bounty requires reaching the wanted pilot’s actual sector.

## How much does a colony return?

Each pilot receives the first **6,000 credits** of combined colony withdrawals per UTC day in full, then 35% of any additional amount. The game calculates the fee on cumulative withdrawals. Splitting a collection cannot reduce it. The rule leaves planetary production, fighter assembly, defensive strength and treasury capacity unchanged.

Sol traded along a 12-jump circuit connecting six colony sectors. The nine- and twelve-world tests used additional orbits in the same sectors. All five tests included the same other three pilots at the standard pace.

| Worlds | Setup spent | Net treasury receipts | Receipts less setup | Direct ROI | Payback day | Day 30 cash | Day 60 cash | Lead over Jade on day 60 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 17,712 | 304,157 | 286,445 | 1,617% | 5 | 1,109,354 | 2,361,767 | 0.9% |
| 3 | 60,146 | 545,210 | 485,064 | 806% | 9 | 1,223,516 | 2,647,760 | 13.1% |
| 6 | 124,032 | 845,958 | 721,926 | 582% | 12 | 1,319,345 | 2,938,874 | 25.6% |
| 9 | 187,712 | 1,132,427 | 944,715 | 503% | 14 | 1,360,741 | 3,127,567 | 33.6% |
| 12 | 251,709 | 1,404,662 | 1,152,953 | 458% | 16 | 1,398,964 | 3,329,089 | 42.2% |

For six colonies, Sol spent 17,500 credits on five additional Seed torpedoes, 88,200 on building levels and 18,332 buying the exact materials consumed by those buildings. The first torpedo came with the ship. Sol collected 402,378 credits after fees by day 30 and 845,958 by day 60. The 3,320 credits from ferrying 830 settlers count toward cash only.

Direct ROI divides receipts less setup by setup spending. Materials use the oldest reserved units at their actual purchase prices, including price changes during bulk orders. Unused inventory, the ship, lost trading opportunities and player time are excluded. Payback is the first day cumulative receipts cover cumulative setup spending and stay ahead for the rest of the test. These returns require repeated visits. A full treasury stops accumulating income.

**A limit of the test** is that the founder always controls a productive route. No pilot bombards, raids or blockades those colonies. The [separate bombardment playtest](FRONTIER.md) measures industrial damage. Twelve worlds still give a substantial lead, so large concentrated holdings are worth watching during live play.

## Starting later or changing careers

In two additional four-pilot runs Jade joined Sol on the same colony circuit. Both founders used six planets, sharing sectors but holding separate orbits. The other two pilots kept their original strategies.

| Jade’s strategy | Cash at switch or start | Jade day 30 | Jade day 60 | Sol day 60 | Jade behind Sol | Jade recovers setup costs |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Trade for 14 days, then settle | 491,716 | 1,185,316 | 2,792,866 | 2,833,871 | 1.4% | Day 26 |
| Join on day 15 as a new settler | 12,500 | 570,716 | 2,206,886 | 2,870,567 | 23.1% | Day 26 |

The career change preserved Jade’s equipment, turns, chart and earnings. The late player started with no saved turns or income and played 46 days. Both began settling on day 15 and broke even on their twelfth active day as a founder. Neither received a catch-up bonus.

## Does more flying change the winner?

| Target jumps per session | Day | Jade | Sol | Vex | Lynx |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 30 | 485,917 | 509,097 | 647,462 | 501,318 |
| 4 | 60 | 993,607 | 1,371,237 | 1,273,607 | 984,768 |
| 24 | 30 | 1,238,288 | 1,002,251 | 907,776 | 1,014,219 |
| 24 | 60 | 2,657,678 | 2,283,221 | 1,799,816 | 1,986,565 |

At four jumps per visit Vex led at day 30 and Sol overtook Vex by day 60. At 24 jumps per visit Jade led at both checkpoints. The 96-turn limit, repeat trips past depleted markets and convoy cooldowns all constrain additional earnings.

## Reproduce

Run from the repository root with Node.js 24. Each 60-day run reports day 30 separately. The game engine applies every action. Fixed routes, play order, the default planet seed and deterministic pilot decisions make the results reproducible. The simulator records which pass through Relay-7 the settler is on because the circuit crosses that sector twice. The role strategies are examples, and players can combine them.

```sh
node starhaul-service/balance.mjs 60 12 4
node starhaul-service/balance.mjs 60 12 3
PIVOT=15 node starhaul-service/balance.mjs 60 12 4
LATE=15 node starhaul-service/balance.mjs 60 12 4
node starhaul-service/balance.mjs 60 4 4
node starhaul-service/balance.mjs 60 24 4
for n in 1 3 6 9 12; do
  WORLDS=$n node starhaul-service/balance.mjs 60 12 4
done
```

The six-world target and twelve-world test range belong to the simulator. Planet ownership remains uncapped in the game, with five orbits per sector and nine personal live sectors.
