# Emberbell

[Play Emberbell](https://www.joshcodes.ai/emberbell/). The first five tiers are playable across 17 routes. Clear Bell Tower to reach the [Stormglass Coast](STORMGLASS.md), then relight Crown Lighthouse to enter the Walking Forest.

Each login has one private shop. Guest play starts on the first action. Register to keep that shop across devices. Keep credentials safe. There is no email recovery.

## Daily checklist

Open **Daily checklist** in Shop or Forge, or review it before you close. Tap a task to jump to it. One filled order and one item on the shelf earn those checks. The work check shows when you can carry all remaining work into tomorrow, up to 2 points. Dispatch or rest is the last step. These goals are optional. Training, journal gifts, recruitment quests and the workbench appear separately as they become available.

At **rank 2 (5 XP)** in a trade, choose its specialty before your first craft or reforge of the day. You can choose from the checklist or the recipe. The recipe shows the effect on that item. Choosing costs nothing and returns you to your recipe. If you skip, that trade has no bonus until dawn. A craft that earns rank 2 also locks the trade for today.

- **First craft** adds 5 base quality on the first craft or reforge in that trade.
- **Save a staple** returns one iron, ashwood, linen or herb on the first Careful craft in that trade. A regular craft locks the choice and leaves the refund available. A Careful recipe without a staple uses the chance and returns nothing.

Your picks carry over. When the shop reopens at dawn the bonuses refresh and you can change each pick until you craft in that trade. Opening the checklist reads your current shop without changing your save or advancing the day.

## Forge and shopping

Tap **Ready**, **Buy** or **Missing** at the workbench to see matching recipes across all unlocked tiers. Each count considers one recipe at a time. **Buy** shows the total gold needed to cover a shortage. **Reforge** on a badge means the price or availability depends on using an existing piece. Check the source and quality risk before committing. A shelf item must come off the shelf first.

**Buy missing supplies** buys just the ingredients for the selected version of a recipe. It costs no work, keeps enough gold for Refine if selected, and leaves you on the recipe. A Careful refund happens after crafting, so you need the full cost in stock first.

**Pin** tracks up to five recipes per shop, including future tiers. A pin can use a specific reforge source. Open **Pinned** in the Forge, Map, Materials or daily checklist to see combined needs and the cost of market goods. Tap an ingredient to visit the market or see a route that drops it. Stock is shared across pins. Pinning reserves nothing. Crafting a target clears its pin. Listing, selling, dismantling or transforming a source resets its other plan to a fresh craft.

## Gilding

Visit **Forge → Gilding** or open an item’s story. Once you have made a pattern, you can pay to teach its enchantment to a later piece in the same line. This works on existing gear and fresh crafts. For a piece where two branches reunite, either branch can contribute an enchantment you have unlocked. Regular reforging still teaches the previous form’s enchantment for free from Tier III on.

| Earlier pattern | Gold per item |
| --- | ---: |
| Magpie Pin | 120 |
| Tier II | 90 |
| Tier III | 150 |
| Tier IV | 210 |

Try the enchantment on a route before paying. Gilding costs no materials or work and keeps quality, wearer and history. An empty slot activates the new effect immediately. If the slot is occupied, the current effect stays active. Each piece can use one enchantment at a time. Switching among learned effects is free.

**Magpie’s Eye** lets a Glasswing Brooch, Cloudwing Pin, Anchor Brooch, Bramble Pin or Moonlit Pin inherit the Magpie Pin’s gathering effect. With Mark, a successful expedition brings home one extra unit of the first route material. It cannot add another bonus to a material already boosted by another source. For example, use Scout 4 to collect a different reward when Magpie’s Eye covers the first.

## Keeper’s journal

The **Field report** opens with a summary of each party’s outcome, XP and loot. Tap a story or bond to read it, or open **Full report & synergies** for the complete log and illustrated combinations. Reopening a report uses the saved results from that morning, even if you have changed equipment or spent work since then.

Visit **Shop → Journal** for the four regional stories. Each has an opening scene, two linked expedition challenges and two one-time material rewards. The field report opens newly earned scenes. A green objective on the Map means a successful trip with the displayed effects will count. Check the weather after Clearwater Tea. An Echo needs a spell to repeat.

| Region | Gear tier and unlock | Challenges in order |
| --- | --- | --- |
| Valley | I Village at the start, II Cinderweave at Toll Bridge | Mark in Glasswing Wood, then Ward at Bell Tower |
| Stormglass Coast | III Stormglass at Signal Quay | Spark in rain at Drowned Steps, then Shelter in rain at Crown Lighthouse |
| Walking Forest | IV Briarheart at Rootway | Mend at Fern Falls, then a Thorns counter at Heartwood Throne |
| Mirror Abbey | V Moonlace at Silver Road | Echo a spell at Rain Cloister, then cast Mend, Moonbeam and Echo at Mirror Abbey |

**Party → Companion bonds** has a two-part story for each of the six pairs. Clear two different routes together to read both scenes and earn a gift. Repeating the same destination, splitting the pair, resting or suffering a setback gives no additional bond progress. Reading is free. Collect rewards from the journal while the shop is open.

Existing shops unlock the opening scenes and recruitment quests from saved clears. Earlier saves have no record of the exact party or effects on past victories. Challenges and bonds count trips as they resolve after this update. A challenge must be unlocked at departure. Both parties use the same snapshot of chapter progress. No release migration or advance to the next day is required.

## Companions and two parties

Visit **Party** to see both quests or open an available invitation in **Shop**. Either recruit can join first. Show an item from stock, equipped gear or the shelf. The item stays where it is. Joining uses materials and no work, with 10 XP and two unspent points for each recruit.

| Companion | Clear | Show | Bring | Innate effect |
| --- | --- | --- | --- | --- |
| Sylva | Fern Falls | Guard coat, such as Smith’s Apron | 1 Heartbriar and 2 Herb | Mend casts once for +2 power |
| Lune | Mirror Abbey | Direct Ward gear, such as Dewglass Rod, or Mirror Bell | 1 Moonlace and 1 Moonlit dew | Echo repeats the first spell at half power |

Plan one or two trips on the Map. Tap a portrait to swap, rest or add a traveler. Each party takes one or two heroes. Bosses require a pair. When three or four heroes travel, the two parties must take different routes. Two solo travelers can still visit the same route. The draft stays on this device until confirmation. Closing stores the dispatch in the shop save. Travelers gain XP separately. Shop work, daily delivery and dawn are shared.

The [two-party study](tests/parties-study.mjs) continues a synthetic Bell Tower save with normal +0 rolls. Sylva takes spare equipment on solo trips. At the end of the study the parties can earn 6 Moonlace combined from Mirror Abbey and Stillwater Choir, rising to 7 with Oracle 5. One party in the same build earns 4 from Mirror Abbey. These results depend on loadout and training.

## Run and test

Serve the repository root over HTTP for a visual preview. The production Worker accepts browser requests from the Joshcodes origins only. For local play, use a separate local D1 database, point the frontend endpoint at a local Worker and include the local preview origin only in that development copy. No client build is needed.

Run these commands from the repository root with Node 24.

```sh
node emberbell/tests/engine.mjs
node emberbell/tests/daily.mjs
node emberbell/tests/supplies.mjs
node emberbell/tests/stockroom.mjs
node emberbell/tests/gilding.mjs
node emberbell/tests/brief.mjs
node emberbell/tests/companions.mjs
node emberbell/tests/stories.mjs
node emberbell/tests/parties-study.mjs
node emberbell/tests/coast.mjs
node emberbell/tests/backend.mjs
node emberbell/tests/synergies.mjs
node emberbell/tests/skills.mjs
node emberbell/tests/balance-study.mjs
node emberbell/tests/quality-study.mjs
```

The engine tests play through the first district. The coast suite continues a synthetic pre-update Bell Tower save and tests both branches, inheritance, forge odds and weather. Backend tests use disposable SQLite databases for sessions, stale requests and dawn. The synergy tests reconcile power, materials and conditions with the expedition forecast for every recipe and route. The quality study models five crafting strategies across twelve tiers.

## Production

GitHub Pages serves this directory. Deploy worker.js as the main ES module with game.js and stories.js as ES modules to the emberbell Worker under joshcodes-ai.workers.dev. Bind the dedicated emberbell D1 database as DB. The initial tables and indexes are in schema.sql. Deploy future changes to the shared game rules to both the Worker and Pages. Do not reorder recipe, skill branch or route IDs in existing saves.

The Worker stores a revisioned shop snapshot with the preceding action and pre-dawn snapshots for recovery. Guest play uses a device token. Registering rotates that token. Login is independent of Starhaul. Server time controls dawn at 00:00 UTC. A closed shop settles only once upon return. No scheduled job needed.

Illustrations and sprite sheets are original generated game art. Interface icons are from Lucide, see assets/lucide-license.txt. The browser loads Lora and Nunito Sans via Google Fonts with system fallbacks.

## Save compatibility and midnight

The Tier IV and V release requires no production save reads, writes or migrations. Deploying it does not advance a day, reroll gear or settle pending trips. Existing shops keep their equipment, quality, XP, item histories and dispatch odds. Missing materials and route preparation count as zero. New points remain unspent. Shops that already cleared Crown Lighthouse can select Rootway on their next open day. The morning report records up to three illustrated combinations per expedition at settlement. Old reports remain readable without them.

Existing closed shops due at 05:00 UTC use the next midnight after that deadline on their next read. The usual revision check guards settlement. Open days wait for the keeper.

## Skills and synergies

Open **Skills & synergies** in the shop to see how each trade earns XP, what the next rank unlocks and how orders affect luck. The Forge shows the skill and pattern bonuses that go into each craft.

In **Party → Skills**, heroes earn a point at 4, 10 and 18 XP. The fourth needs 22 XP and Crown Lighthouse cleared. The fifth needs 30 XP and Heartwood Throne cleared. A clear gives each traveler 2 XP and a setback gives 1. The next point preview shows how training would change the current trip. Learn and refund points for free while the shop is open. Both actions save immediately.

Open **Party synergies** or **Map → See synergies** to trace power and extra materials to their sources. Gear effects can cross between heroes traveling together. For example, Neri’s Firefly Bow gives Asa’s Coalheart Saber Spark for +3 power. Wickmage 3 raises that bonus to +5. Rain requires Shelter for this combination. Each split expedition has its own breakdown.

These previews use the current plan or the saved dispatch after closing. Viewing them spends nothing and rolls no outcomes.

Guard is a shared equipment effect. With Guard, Asa’s Sentinel 2 grants Ward and leaves Guard active. Ward blocks the tower’s darkness. A perk marked **Covered** has another source. A Copper Bell can come off if Sentinel 2 and Guard are present. Inspect the equipment first to see the power and loot changes. Use the arrows above the illustrated combination to see each active synergy.

## Briarheart and Moonlace

Free Rootway to unlock seven Tier IV patterns. Each can be forged fresh or from either of the corresponding Storm and Harbor patterns. Free Silver Road to unlock seven Tier V patterns. Reforging keeps the previous memories and adds the departing pattern’s enchantment. Only one memory per item can be active.

| District | Route targets in order | Combination to try |
| --- | --- | --- |
| Walking Forest | Rootway 34, Fern Falls 39, Thorn Maze 43, Heartwood Throne 46 | Briar Wand casts Mend for +2. Thornseed grows Thorns. Guard lets Thorns counter once for +3. |
| Mirror Abbey | Silver Road 46, Rain Cloister 50, Stillwater Choir 53, Mirror Abbey 58 | Moonlace Rod casts Moonbeam for +4. Mirror Bell echoes it for +2 if it is the first spell. |

Each spell fires once. Cast order is Asa, Neri, Sylva, then Lune, regardless of recruitment or dispatch order. Mend precedes Moonbeam on the same hero. Echo copies power only. From Signal Quay onward, named effects apply once per expedition and a material can earn at most one bonus unit.

| Hero and branch | Rank 4 | Rank 5 |
| --- | --- | --- |
| Asa • Sentinel | With Guard, Mend grows Thorns | Ward grants Echo |
| Asa • Duelist | Asa’s blade and Mark let Thorns counter without Guard | Asa’s blade and Mark cast Moonbeam |
| Neri • Scout | With Mark, choose the bonus route material on the Map | With Mark and Echo, exchange the staple for a different route material |
| Neri • Wickmage | Spark casts Mend | Spark lets Echo copy the first spell at full strength |
| Sylva • Druid | Mend grants Ward | With Ward, find an extra unit of the last route material |
| Sylva • Thornweaver | Sylva’s blade and Mark let Thorns counter without Guard | +2 power with Mark and Thorns |
| Lune • Oracle | +2 power with Mark | With Ward and Mark, find an extra unit of the first route material |
| Lune • Spellweaver | +2 power with Mend and Moonbeam | Ward lets Echo copy the first spell at full strength |

The [balance study](tests/balance-study.mjs) enumerates 19,872 gear, route and training combinations at standard quality and checks the effect of upgrading each piece to Fine. It also plays two paths from a pre-coast save with normal +0 rolls, no purchases and no extra trips. Its output includes equipment, skill choices, XP timing and work spent. These guaranteed clears describe the tested builds. Actual forge rolls vary.

## Forge rolls

The browser previews the same odds the Worker uses. Only a validated craft rolls quality. Normal variation is uniform from −4 through +6. Critical success adds 20 and critical failure subtracts 15, subject to the tier’s limits. Each liberated route and each order filled today adds 1 luck, up to 8. Critical success starts at 6% and increases by 2 percentage points per luck. Failure starts at 6% and falls by 1 point per luck and craft rank to a 1% minimum. Careful work eliminates critical failures.

## Workbench and carryover

A shop starts with four daily work points. Up to two unused points carry into the next open day, even after a longer absence. The total is capped at six, or seven after upgrading. Clearing Toll Bridge unlocks the improved workbench in the Forge. The one-time 150 gold purchase increases daily work by one immediately and permanently. Saves from before the workbench update default to an ordinary bench with no carried points.

## Reforging

Use **Forge → Reforge** or open a piece in Inventory. A durable Tier II through V recipe can make a separate piece or reforge a compatible item. Take listed gear off the shelf first. Naming is optional. Leave the field blank to keep an existing name or use the default pattern name. A reforge preserves the item’s identity, wearer, chronicle and lifetime wins, replaces its primary ability and saves one ingredient.

Village → Cinderweave protects the previous quality plus a victory bonus, capped at 100. After Signal Quay, each of the seven Cinderweave gear patterns branches into Storm and Harbor. A reforge unlocks an inherited enchantment. The new quality floor protects 80% of the old score, rounded, plus up to five victories in the current form. Confirm any possible loss before spending. See the [coast guide](STORMGLASS.md) for all fifteen recipes, party combinations and Q100 odds.
