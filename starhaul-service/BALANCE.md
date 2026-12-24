# Starhaul · Three weeks of asynchronous play

Four scripted pilots shared a galaxy for 21 simulated days. In the standard run the richest pilot finished with 1.32 times the credits of the poorest. The same schedule with three pilots produced a 1.21 ratio.

## Standard four-pilot run

| Pilot | Day 1 | Day 7 | Day 14 | Day 21 | First flagship |
| --- | ---: | ---: | ---: | ---: | --- |
| Trader | 21,879 | 302,658 | 766,149 | 1,251,036 | Aurora, day 12 |
| Settler | 6,892 | 352,088 | 1,000,936 | 1,649,275 | None |
| Pirate | 22,941 | 302,547 | 835,848 | 1,365,466 | Revenant, day 6 |
| Patrol | 21,340 | 454,275 | 951,264 | 1,396,527 | Aurora, day 4 |

Balances are spendable credits. The settler founded six colonies and landed 480 colonists. The patrol claimed 55 bounties. The pirate used nearly all available turns each day. The settler had the lowest first-day balance because of investment in colonies, then held the lead from the second week.

## Sensitivity to play frequency

Each pilot had three play windows per day. The jump target is per window. The ship, daily allowance and actions taken can limit the actual distance flown.

| Pilots | Jump target | Trader | Settler | Pirate | Patrol | Highest / lowest |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 4 | 371,581 | 555,711 | 617,623 | 522,770 | 1.66 |
| 3 | 12 | — | 1,648,911 | 1,367,714 | 1,480,937 | 1.21 |
| 4 | 12 | 1,251,036 | 1,649,275 | 1,365,466 | 1,396,527 | 1.32 |
| 4 | 24 | 1,532,594 | 1,194,502 | 1,194,839 | 1,633,217 | 1.37 |
| 4 | 80 | 1,392,701 | 741,941 | 998,887 | 1,504,182 | 2.03 |

The 80-jump stress run uses up the daily allowance early. This makes it harder for the settler to return later in the day to collect colony income. Patrol leads in this scenario. Casual play favors piracy.

## Adjustments and limits

An early four-pilot run gave the settler 5,814,585 credits and the trader 1,507,093, a 3.86 ratio. The first two flagships unlocked on day one. The final rules give 96 turns per day, a 20-minute colony cycle and 400–1,900 credits of storage per colony. Patrol and piracy points accumulate over more encounters. The Aurora costs two turns per jump. The heavy cruiser can carry a full freighter's passengers. The settler script also keeps ferrying when existing colonies have room.

Run `node starhaul-service/balance.mjs 21 12 4` from the repository root. The arguments select days, target jumps per play window and pilot count. The deterministic scripts start at 06:00, 12:00 and 18:00 UTC with pilots staggered an hour apart. They share a single in-memory world, trade using stock-dependent prices and pay for all equipment. Five simulated seconds pass per action. Each credit ledger must reconcile and each pilot must stay within its turn, fuel and cargo limits. All pilots trade and take contracts when profitable. The three-pilot test omits the trader.

These are scripted strategies on one map with a fixed play order. Friends may discover stronger strategies or play at different rates. The simulations exercise the game rules. Separate database tests check concurrent purchases, duplicate actions, changing bounty targets and competing resets.

## Defending one planet for 21 days

The standard trading runs above do not target player treasuries. A separate stress test in `starhaul/defenses.test.js` puts a Specter and a Revenant in orbit around a level-three citadel with seven fighters and six mines. The two ships have enough reserves to pay for repairs after every raid. They try to raid every three hours. The founder returns once a day to collect income and replace spent mines.

Of 168 attempts, the six-hour shield rejected 84 without charging the pilot. The remaining 84 raids took no credits. The permanent defense of 45 stopped the Specter. Each Revenant raid needed one mine to defeat its 48 power. Restocking the 42 mines used cost 1,680 credits over three weeks. With no restocking, the seventh Revenant raid can reach the treasury. A smaller colony can stop a Kestrel with a level-one citadel, four fighters and a mine.

A successful raid adds one point of infamy. The bounty increase equals the credits stolen up to a cap of 600. This keeps a small theft from generating a large bounty for another player to collect.
