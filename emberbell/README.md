# Emberbell

[Play the first two tiers](https://www.joshcodes.ai/emberbell/). One private shop per login. A guest starts on the first action and can register to keep that same shop. Keep credentials safe. There is no email recovery.

## Run and test

Serve the repository root over HTTP for a visual preview. The production Worker accepts browser requests from the Joshcodes origins only. For local play, use a separate local D1 database, point the frontend endpoint at a local Worker and include the local preview origin only in that development copy. No client build is needed.

With Node 24, run `node emberbell/tests/engine.mjs` and `node emberbell/tests/backend.mjs`. The backend tests use disposable SQLite databases. They exercise account and session flows, stale requests and the dawn boundary. The engine tests include a full first district playthrough.

## Production

GitHub Pages serves this directory. Deploy worker.js as the main ES module with game.js as a second ES module to the emberbell Worker under joshcodes-ai.workers.dev. Bind the dedicated emberbell D1 database as DB. The initial tables and indexes are in schema.sql. Deploy future changes to the shared game rules to both the Worker and Pages. Do not reorder recipe, skill branch or route IDs in existing saves.

The Worker stores a revisioned shop snapshot with the preceding action and pre-dawn snapshots for recovery. Guest play uses a device token. Registering rotates that token. Login is independent of Starhaul. Server time controls dawn at 05:00 UTC. A closed shop settles only once upon return. No scheduled job needed.

Illustrations and sprite sheets are original generated game art. Interface icons are from Lucide, see assets/lucide-license.txt. The browser loads Lora and Nunito Sans via Google Fonts with system fallbacks.
