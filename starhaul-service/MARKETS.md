# Player markets and civilian traffic

## Choosing a location and a price

Visit a frontier sector beyond #7. A belt supports a mine. Empty space and public ports support a trading post. You can operate three of each and monitor up to nine sectors. Open **Set prices** at your post to set an asking price of 1–9,999 whole credits per unit. Each post holds 40 units across all goods.

The construction screen previews the highest local NPC bids. At public ports, civilian crews only seek imports. In empty space all four goods can attract buyers. Each ship has a fixed budget at a given stop. Only some crews can afford the highest bid. Price above it to reserve an item for pilots.

A civilian arriving at a stocked post buys at the owner's price if the asking price fits its budget. Each post can fill one NPC order every two hours. A crew takes up to three ore or provisions, two microchips or one crystal. A partial sale also closes that ship's order for this stop. Otherwise, a visiting pilot can fill the entire order in person for a premium before the ship leaves.

Human pilots can buy at any time, subject to stock, credits and hold space. Operators can review the eight latest sales and outstanding proceeds in person or via live coverage. They must visit to change prices, restock or collect. Neither proceeds nor receipts enter shared charts.

## What sold over 60 days?

**A higher price paid off on busy routes. In deep space the lower price won.** Three mines supplied three posts at the same asking price. Each cell shows ore sold and gross credits received from NPCs. There were no human buyers in this test.

| Asking price | Importing ports #43, #69, #75 | Empty #13, #14, #15 | Empty #701, #704, #705 |
| ---: | ---: | ---: | ---: |
| 80 | 2,127 / 170,160 | 2,127 / 170,160 | 2,016 / 161,280 |
| 95 | 2,127 / 202,065 | 1,929 / 183,255 | 1,467 / 139,365 |
| 104 | 1,734 / 180,336 | 1,025 / 106,600 | 558 / 58,032 |
| 110 | 0 / 0 | 0 / 0 | 0 / 0 |

The three mines cost 9,000 credits and the three posts cost 6,000. The best tested setup retained **187,065 credits** after construction. At 110 credits all three warehouses eventually filled and blocked further deliveries. The maximum civilian ore budget anywhere is 108 credits.

The same pilot emptied the mines and listed ore once per day while space remained. The first load included the three opening units. The following 59 daily loads supplied at most 36 units each. The final 24 hours allowed sales before collection on day 60. The test moves pilots directly between sites to isolate production and demand. Real pilots must spend their own turns hauling, face raiders and choose between supply runs and other opportunities. No automated freighters are involved.

For comparison, a second scenario had a human buyer purchase every load immediately at 80 credits and resell it locally. This included one additional pickup on day 60. The operator sold 2,163 units for 173,040 credits over 183 orders. The human buyer earned 50,479 credits on resale. All nine holdings including three colonies reported live. Colony revenue is excluded in both cases.

## Direct sales to passing crews

The 84 civilian ships cover every sector. In 86,400 one-minute samples, at most two ships were present in any one sector. Five core shuttles, 17 frontier crews and 62 deep-space ships advance one hop every three minutes. On average they occupied 4.75, 16.25 and 61.04 distinct sectors in their respective ranges. Roughly two sectors at a time hosted a pair of ships.

In separate three- and four-pilot tests, each pilot flew three 12-jump sessions per day for 60 days. Pilots tried to carry one order of each commodity and filled profitable orders using stock bought elsewhere. No player posts competed in these runs. Profit per day deducts the purchase cost of sold cargo. It excludes survey rewards, unsold inventory and other income.

| Route | Orders with 3 pilots | Profit per day | Orders with 4 pilots | Profit per day |
| --- | ---: | ---: | ---: | ---: |
| Core shuttle | 1,032 | 2,417 | 1,036 | 2,428 |
| Regional | 271 | 671 | 262 | 644 |
| Explorer | 97 | 238 | 99 | 236 |
| Hauler | — | — | 83 | 193 |

## Consistency and reproduction

A stop belongs to one ship at a particular time. The server projects arrivals from the post's last accepted action, skipping straight to the next eligible crew. A full post can make at most 40 sales before it runs dry, even if the owner stays away for years. Refreshing the screen never changes the world or grants a second order. Successful post commands commit the projected balance, stock and receipts together. Stale transactions must refresh their quote. A price change takes effect on future arrivals.

Run these commands from the repository root with Node.js 24. Both simulations start on January 1, 2027 UTC. Change the day argument to shorten or extend the interval.

```sh
node starhaul-service/outpost-balance.mjs 60
node starhaul-service/traffic-balance.mjs 60
node --test starhaul/{traffic,outposts,relays,intel}.test.js
```
