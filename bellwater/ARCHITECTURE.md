# Bellwater technical map

Use this page to find the code and a focused test. [Working agreements](AGENTS.md) cover verification and publishing. [Design](DESIGN.md) records player intent and balance. [Connection](CONNECTION.md) covers Age III. Paths below are relative to this directory.

## Starting the game

GitHub Pages serves HTML, CSS, ES modules and media directly at `https://www.joshcodes.ai/bellwater/`. There is no frontend build step. Each page loads [shell.js](shell.js) for menus and fullscreen. [account.js](account.js) resolves sign-in, checkpoint conflicts and the selected slot before importing the module specified by `data-entry`. Keep campaign imports behind that boundary. The module binds its slot when it loads.

| Entry | Controller | Where to look |
| --- | --- | --- |
| `index.html` · age | [age.js](age.js) | Campaign, clock, Visit, Journal and chapter actions. `guildBoard` connects the shared town, save callback and redraw to the desk. |
| `belfry.html` · app | [app.js](app.js) | `expedition.js` for the approach, `belfry-fight.js` for the encounter. |
| `generator.html` · powerhouse | [powerhouse.js](powerhouse.js) | `defense.js` for protecting Tess. Practice and story have separate records. |

## Who owns a change?

In the table, `s` is the active town. Test names are stems. For example, run `node --test --test-isolation=none hall.test.js menus.test.js` here on Node 24. Pick the row nearest the change and add the affected caller or consumer. The repository’s default `npm test` omits Bellwater.

| Change | Start here | Focused tests |
| --- | --- | --- |
| Town state, actions, older saves | [campaign.js](campaign.js) · `fresh`, `move`, `restore`, `loadTown`, `saveTown`. Each subsystem reads its own saved fields. | `campaign`, `backup`, `recovery` |
| Time, production, standing orders | [clock.js](clock.js) · device time for light, saved home zone for daily and Monday boundaries. `campaign.elapse` advances whole hours and keeps the remainder. [resource-ledger.js](resource-ledger.js) shares `hour` with forecasts. `settlement.js` applies orders and limits. | `clock`, `resource-ledger`, `forecast` |
| Morning report, pins, activity priorities | [activities.js](activities.js) and `guidance.js` identify work. `activity-plan.js` sorts and filters, `activity-credit.js` predicts progress. `report-ui.js` and `activity-ui.js` present it. | `activities`, `activity-plan`, `activity-credit`, `goal-pins` |
| Actual daily and weekly progress | [board.js](board.js) · `prepareBoard`, `deed`, `credit`. `projects.js` defines civic projects. `service.js` and `mentoring.js` handle help and practice. | `board`, `service-week`, `mentoring` |
| Wisp and delegation | `board.js` · `leave` → `step` for personal play, `dispatch` → `report` for a crew. Both use `settle`. [wisp.js](wisp.js) runs the trail. `trail-orders.js` owns the shared signature choices. `doctrines.js` resolves captains and chapter advice, `crew-orders.js` decides before a roll and `captain-ui.js` shows the reasoning. `field-sites.js` defines finds and rewards. | `wisp`, `wisp-rewards`, `trail-orders`, `crew-orders`, `field-training`, `field-balance` |
| Guild, skills, equipment | [company.js](company.js) for recruits and crews, `guild.js` for roster and field kit, `equipment.js` for gear. `gear-compare.js` previews a fresh departure. `folio.js` shows Gear and Chapters. | `company`, `guild`, `gear-compare` |
| Manufacturing and investments | [fabrication.js](fabrication.js) owns `s.works`, recipes, teaching, partner agreements, bounded shelves, claims and the weekly supply allowance. `resource-ledger.hour` runs `produce` after standing orders. `service.js` checks the second request and helper before using a spare. Replace the works object on change so forecasts can safely use a shallow town copy. `fabrication-ui.js`, `fabrication-art.js` and `fabrication.css` present the workshop. | `fabrication`, `provision`, `resource-ledger`, `permanent` |
| Field orders and keepsakes | [field-orders.js](field-orders.js) quotes loads, freezes sources, validates moves and formats receipts. `tactics-industry.js` and `tactics-region.js` supply phase checks, effects and previews. `story-captain.js` scores permitted orders and records actual choices. `field-ui.js` renders departure and play controls. `works-keepsakes.js` derives nine possible awards from the signed source IDs in `s.age.keepsakes`. | `field-orders`, `story-captain`, `tactics-industry`, `tactics-region`, `gear-compare` |
| Atlas, inventions and neighbors | [atlas.js](atlas.js) uses a separate random sequence for the valley. `research.js` derives evidence from prior results. `borough.js` and `neighbors.js` handle planning and agreements. | `atlas`, `research`, `borough` |
| Prestige and permanent choices | [pavilion.js](pavilion.js) shows the bells. `permanent.js` and `upgrades.js` summarize progress. `bonus-preview.js` evaluates alternatives on copies. Check the actual outcome against the preview. | `pavilion`, `permanent`, `bonus-preview` |
| Town, districts, families and festivals | [town.js](town.js) paints the quay. `districts.js` and `district-art.js` handle the map. `waterfront.js`, `family.js`, `festivals.js` and `almanac.js` determine visit content. | `districts`, `waterfront`, `family`, `festivals` |
| Guildhall, memories and rewards | [hall.js](hall.js) projects the live room. `hallbook.js` reconstructs past rooms. `chronicle.js` records firsts, `celebrations.js` derives scenes and replay credit. `sketchbook.js` illustrates the field notes in `almanac.js`. | `hall`, `chronicle`, `optional-celebrations`, `sketchbook` |
| Dialog navigation and layout | [board-ui.js](board-ui.js) registers desk sections in `extras`. Follow a section’s `views`, `select`, `snapshot` and optional `paint`. [menus.js](menus.js) restores the return path, focus and scroll. See `viewport.css` and the feature stylesheet. | `menus` plus the section test and a touch check |

## Following an expedition

1. **Find the gate.** [campaign-age.js](campaign-age.js) derives the current age. The first car opens II. `lineBell` completes Industry. Signing the exchange opens III, with a fallback for towns that already reached the postbag. [guild-library.js](guild-library.js) groups replays by the outing’s original age. Use [chapters.js](chapters.js) `available` for eligibility.
2. **Register the outing.** Age I uses the chapter registry and the two standalone pages above. [industry.js](industry.js) defines the Age II route and dispatch previews. For a working example, follow `works-apprentice.js` through `works.js` and `works-art.js`. [connection.js](connection.js) assembles the Age III road, voices, summit and side branches. Check `connectionReady` for prerequisites.
3. **Freeze departure.** `openEpisode` stores `{ctx, orders}` in `s.age.files[id]`. Carry forward only needed facts via `chapters.js` inputs or Connection’s `history` and `departurePlan`. A paused outing must resume with its original kit and costs. Preserve old command IDs and rule versions when changing a puzzle.
4. **Resolve once.** `age.js` shows the module’s `view` and `paint`. `chapters.play` validates the command against the available actions and spots, then calls `act`. Resume and undo rebuild from `initial` and recorded orders. The first chapter finish writes `s.age.results[id]`, applies rewards and calls `deed`. Ordinary replays preserve signed decisions. Explicit challenge marks, celebrations and repeatable ridge deliveries have separate paths.
5. **Check consequences.** Exercise the player controls, including retry, resume and an optional goal. Compare actual rewards with previews. Check first completion, replay and the next age’s use of the result. For a Cinder Lots example see `cinder-layout.test.js` and `cinder-saves.test.js`. Other starting points are `chapters.test.js`, `industry-goals.test.js` and `connection-goals.test.js`.

**Field order path** · Fresh II and III departures set `ctx.ordersV` and snapshot `ctx.fieldPlan` in the same file. A major load occupies the shipment slot. Charge only after validating a new departure. `chapters.takeOrder` handles normal commands and `use:<id>` both live and on restore. `current.used` and immediate feedback are rebuilt from orders outside the puzzle state, so puzzle retries cannot create extra actions. Move predicates must be read-only and safe at every phase. A move must leave a legal next command. Earlier files without a version keep their rules. Signed II reports carry `dispatch` and regional reports carry `fieldReceipt`. Exclude both from subsequent regional facts. Replays may fill a project keepsake slot without changing those receipts.

## Captain decisions and replay

- Preferences live in `company.doctrines` and `company.storyCrew`. Derive experience from distinct field jobs including old `board.xp` records. Exclude home-only practice. Missing preferences mean Balanced and the first ready crew.
- Freeze the led trail’s `kit.trailOrder` or the dispatch’s `board.away.decision` and supply eligibility at departure. Validate on read. Missing snapshots preserve older trips. Build the receipt from the original decision. Recheck availability and the home-day and week limits against `works.supply` when the crew returns. Save the actual purchase in `day.provision` and the Wisp review.
- Story replay applies the recorded `watch:on`, `watch:off`, `crew:<id>` and `night:<turn>=<key>|…` commands. Never rerun the scorer during restore or undo. Keep ordinary action budgets, first-completion receipts and story outcomes authoritative.

## Saves and shipping

- `loadTown` restores, applies elapsed time and saves. For disposable previews use a copy, as in `forecast.js`. For tests start with `fresh(now, seed)` and call `prepareBoard(s, now)` when a board is needed. Do not load a player’s browser state for a test.
- `saveTown` → [checkpoint.js](checkpoint.js) `storeProgress` → local storage → `bellwater:change`. The browser batches dirty saves for 45 seconds and tries to flush when leaving. The selected profile and four records per slot sync together. Preserve the key list, revision checks and local recovery paths in `backup.js`, `towns.js` and `recovery.js`.
- The [save Worker](../bellwater-service/README.md) uses Wine Rack for login and a separate Durable Object for progress. Changing origin affects local saves, session handling and the Worker’s allowed origins. For a save contract change, test both slots, old saves, conflicts and restore. Run `node --test --test-isolation=none bellwater-service/worker.test.js` separately **from the repository root** with dependencies installed. Miniflare resolves the Worker within that directory.
- For shipped JS or CSS, follow the changed file’s importers back to the affected HTML pages, including dynamic imports in `account.js`. Update the affected `?v=` references together. Keep module URLs consistent across imports. Documentation edits need no asset version change.
- For an authorized release, [check-release.mjs](check-release.mjs) checks the base, each outgoing commit’s scope and the full game suite. It covers only this directory. See [the release procedure](AGENTS.md#publish-only-on-request).
