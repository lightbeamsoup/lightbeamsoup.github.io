# Emberbell

[Play Emberbell](https://www.joshcodes.ai/emberbell/). The first three tiers are playable through Crown Lighthouse. Clear the Bell Tower to reach the [Stormglass Coast](STORMGLASS.md).

Each login has one private shop. Guest play starts on the first action. Register to keep that shop across devices. Keep credentials safe. There is no email recovery.

## Run and test

Serve the repository root over HTTP for a visual preview. The production Worker accepts browser requests from the Joshcodes origins only. For local play, use a separate local D1 database, point the frontend endpoint at a local Worker and include the local preview origin only in that development copy. No client build is needed.

Run these commands from the repository root with Node 24.

```sh
node emberbell/tests/engine.mjs
node emberbell/tests/coast.mjs
node emberbell/tests/backend.mjs
node emberbell/tests/synergies.mjs
node emberbell/tests/quality-study.mjs
```

The engine tests play through the first district. The coast suite continues a synthetic pre-update Bell Tower save and tests both branches, inheritance, forge odds and weather. Backend tests use disposable SQLite databases for sessions, stale requests and dawn. The synergy tests reconcile power, materials and conditions with the expedition forecast for every recipe and route. The quality study models five crafting strategies across twelve tiers.

## Production

GitHub Pages serves this directory. Deploy worker.js as the main ES module with game.js as a second ES module to the emberbell Worker under joshcodes-ai.workers.dev. Bind the dedicated emberbell D1 database as DB. The initial tables and indexes are in schema.sql. Deploy future changes to the shared game rules to both the Worker and Pages. Do not reorder recipe, skill branch or route IDs in existing saves.

The Worker stores a revisioned shop snapshot with the preceding action and pre-dawn snapshots for recovery. Guest play uses a device token. Registering rotates that token. Login is independent of Starhaul. Server time controls dawn at 00:00 UTC. A closed shop settles only once upon return. No scheduled job needed.

Illustrations and sprite sheets are original generated game art. Interface icons are from Lucide, see assets/lucide-license.txt. The browser loads Lora and Nunito Sans via Google Fonts with system fallbacks.

## Save compatibility and midnight

The Tier III release requires no production save reads, writes or migrations. Deploying it does not advance a day, reroll gear or settle pending trips. Existing shops keep their equipment, quality, item histories and dispatch odds. Missing coastal materials and route preparation count as zero. Shops that already cleared the Bell Tower can select Signal Quay on their next open day.

Existing closed shops due at 05:00 UTC use the next midnight after that deadline on their next read. The usual revision check guards settlement. Open days wait for the keeper.

## Skills and synergies

Open **Skills & synergies** in the shop to see how each trade earns XP, what the next rank unlocks and how orders affect luck. The Forge shows the skill and pattern bonuses that go into each craft.

In **Party → Skills**, heroes earn a point at 4, 10 and 18 XP. A clear gives each traveler 2 XP and a setback gives 1. The next point preview shows how training would change the current trip. Learn and refund points for free while the shop is open. Both actions save immediately.

Open **Party synergies** or **Map → See synergies** to trace power and extra materials to their sources. Gear effects can cross between heroes traveling together. For example, Neri’s Firefly Bow gives Asa’s Coalheart Saber Spark for +3 power. Wickmage 3 raises that bonus to +5. Rain requires Shelter for this combination. Each split expedition has its own breakdown.

These previews use the current plan or the saved dispatch after closing. Viewing them spends nothing and rolls no outcomes.

## Forge rolls

The browser previews the same odds the Worker uses. Only a validated craft rolls quality. Normal variation is uniform from −4 through +6. Critical success adds 20 and critical failure subtracts 15, subject to the tier’s limits. Each liberated route and each order filled today adds 1 luck, up to 8. Critical success starts at 6% and increases by 2 percentage points per luck. Failure starts at 6% and falls by 1 point per luck and craft rank to a 1% minimum. Careful work eliminates critical failures.

## Workbench and carryover

A shop starts with four daily work points. Up to two unused points carry into the next open day, even after a longer absence. The total is capped at six, or seven after upgrading. Clearing Toll Bridge unlocks the improved workbench in the Forge. The one-time 150 gold purchase increases daily work by one immediately and permanently. Saves from before the workbench update default to an ordinary bench with no carried points.

## Reforging

Use **Forge → Reforge** or open a piece in Inventory. A durable Tier II or III recipe can make a separate piece or reforge a compatible item. Take listed gear off the shelf first. Naming is optional. Leave the field blank to keep an existing name or use the default pattern name. A reforge preserves the item’s identity, wearer, chronicle and lifetime wins, replaces its primary ability and saves one ingredient.

Village → Cinderweave protects the previous quality plus a victory bonus, capped at 100. After Signal Quay, each of the seven Cinderweave gear patterns branches into Storm and Harbor. A reforge unlocks an inherited enchantment. The new quality floor protects 80% of the old score, rounded, plus up to five victories in the current form. Confirm any possible loss before spending. See the [coast guide](STORMGLASS.md) for all fifteen recipes, party combinations and Q100 odds.
