# Emberbell

[Play the first two tiers](https://www.joshcodes.ai/emberbell/). One private shop per login. A guest starts on the first action and can register to keep that same shop. Keep credentials safe. There is no email recovery.

## Run and test

Serve the repository root over HTTP for a visual preview. The production Worker accepts browser requests from the Joshcodes origins only. For local play, use a separate local D1 database, point the frontend endpoint at a local Worker and include the local preview origin only in that development copy. No client build is needed.

With Node 24, run `node emberbell/tests/engine.mjs` and `node emberbell/tests/backend.mjs`. The backend tests use disposable SQLite databases. They exercise account and session flows, stale requests and the dawn boundary. The engine tests include a full first district playthrough.

## Production

GitHub Pages serves this directory. Deploy worker.js as the main ES module with game.js as a second ES module to the emberbell Worker under joshcodes-ai.workers.dev. Bind the dedicated emberbell D1 database as DB. The initial tables and indexes are in schema.sql. Deploy future changes to the shared game rules to both the Worker and Pages. Do not reorder recipe, skill branch or route IDs in existing saves.

The Worker stores a revisioned shop snapshot with the preceding action and pre-dawn snapshots for recovery. Guest play uses a device token. Registering rotates that token. Login is independent of Starhaul. Server time controls dawn at 00:00 UTC. A closed shop settles only once upon return. No scheduled job needed.

Illustrations and sprite sheets are original generated game art. Interface icons are from Lucide, see assets/lucide-license.txt. The browser loads Lora and Nunito Sans via Google Fonts with system fallbacks.

## Midnight and forge rolls

Existing closed shops due at 05:00 UTC use the next midnight after that deadline on their next read. The usual revision check guards settlement. Open days wait for the keeper. No inventory reroll or database migration is needed.

The Worker rolls quality once after validating the craft. Normal variation is uniform across −4 through +6, with a separate chance of +20 or −15. Each liberated route and order filled today adds 1 luck. Critical success starts at 6% and increases by 2 percentage points per luck. Failure starts at 6% and falls by 1 point per luck and craft rank to a 1% minimum. Careful work eliminates critical failures. Reforging protects the previous quality plus the victory bonus, capped at 100. The browser computes odds from the same quote without rolling.


## Workbench and carryover

A shop starts with four daily work points. Up to two unused points carry into the next open day, even after a longer absence. The total is capped at six, or seven after upgrading. Clearing Toll Bridge unlocks the improved workbench in the Forge. The one-time 150 gold purchase increases daily work by one immediately and permanently. Existing saves default to an ordinary bench with no carried points.

## Reforging and the next district

Forge → Reforge lists the seven Village-to-Cinderweave paths. Inventory links directly to each upgrade. A Tier II recipe can make a separate piece or reforge a compatible item. Gear on the shelf must be removed first. Naming is optional. Leave the field blank to keep an existing name or use the default pattern name. A reforge preserves identity, wearer, chronicle and win count, replaces the old ability and saves one ingredient.

[Stormglass Coast](STORMGLASS.md) is the Tier III design proposal. The new branches, inheritance rules and quality limits are planned only. Run `node emberbell/tests/quality-study.mjs` for the twelve-tier comparison.
