# Ask My Cellar

The `ask-cellar` Cloudflare Worker sits in front of the existing `wine-rack` Worker. The latter still handles cellar passwords, stock, history, and the live Google Sheets inventory. Their service binding keeps the inventory fetch and credential forwarding within the same Cloudflare account. The browser signs in again when it first switches to the new Worker hostname.

## How questions use the rack

Each turn searches the live inventory. For a lookup, the Worker calculates on-hand quantities, locations and any requested breakdown before limiting the displayed wines to 20. A missing label returns zero results.

The rack and Ask My Cellar share the same bottle-size search. Choose **Bottle size** or search for a format such as `magnum`, `1.5 L`, `1500 mL`, `half bottle` or `large format`. Combine a format with a producer or vintage to distinguish otherwise identical wines. Size filters use the recorded volume and exclude missing sizes. “What bottle sizes do I have?” counts physical bottles by size, including an unrecorded group.

For a recommendation, the model translates the occasion, meal and style into optional grape, region or wine type preferences. The Worker ranks the whole selection, considers recorded drinking windows and makes room for different varieties. If a literal search misses, the Worker can offer alternatives within the requested color. The model can link only bottles from the returned selection. It can infer likely style from the wine details.

For budget questions, the Worker uses current value per bottle (Inventory column U) and falls back to average purchase price (column S) when needed. Valuation questions use only current values. Questions about what was paid use only purchase prices. The Worker skips blank, zero and invalid amounts when filtering or sorting by price. It totals on-hand quantities by source and counts bottles with unknown prices separately. Price questions send the selected numeric prices in USD and their source to the model. Other searches omit prices.

## History notes

Open **History**, choose **Transactions** or **Tasting Log**, and select **Add note** beside an entry. Each event can have one editable note of up to 2,000 characters. **With my notes** filters the current view. Search the rack by note text and open the wine for the full notes. Switch the stock filter to **Out of stock** to find a finished bottle.

Everyone signed in to this cellar shares the notes. The gateway checks each save against live history and stores it in the SQLite-backed `HistoryNotes` Durable Object. The v2 migration adds this class alongside the existing usage ledger. Notes are separate from Google Sheets and leave the tracker’s receipts, tasting fields and quantities intact. The revision check prevents accidental overwrites from stale editors. The key uses the source, wine, date, activity, quantity and occurrence in original sheet order. Appending new events is safe. Manually changing those identifying fields or reordering identical events in Sheets can disrupt the association.

Ask My Cellar can recall notes on finished wines. Recommendations always require stock. For style and pairing requests, a matching note can raise a bottle’s rank. When searching notes, the Worker can send the model up to two short matching excerpts per wine from saved history notes, personal inventory notes or the Tasting Notes field. Ordinary inventory searches omit notes. The Worker excludes receipts, other transaction fields and the rest of the tasting log.

## Activate on Cloudflare

1. In the Personal OpenAI API organization, create the **Wine Rack** project with Global residency. In the project's Limits, set a monthly budget of **$5** and enable **Enforce a hard limit**. Create a dedicated project key with access to GPT-5.4 mini Responses API generation and input token counting. [OpenAI project settings](https://platform.openai.com/settings/organization/projects)
2. In the Cloudflare account that owns the `wine-rack` Worker, deploy `ask-cellar`. Run these commands from the repository root with Node 24 and the locked dependencies installed.

   ```sh
   npx wrangler deploy --config wine-rack-service/wrangler.jsonc
   npx wrangler secret put OPENAI_API_KEY --config wine-rack-service/wrangler.jsonc
   ```

   Enter the key only when prompted by Wrangler, or set `OPENAI_API_KEY` as a **Secret** in the new Worker's Cloudflare settings. The frontend expects `https://ask-cellar.joshcodes-ai.workers.dev`.
3. Verify that the new Worker returns HTTP 401 for an unauthenticated `GET /api/inventory`, then publish the frontend commit. Sign in to the Wine Rack and run the smoke checks below.

## Verify

- Ask “Just for a late night sip” and follow up with “A rich red”. Check for a specific bottle, a reason it would work on its own, and a link to the corresponding on-hand red if one is available.
- Save a history note with a distinctive description. Reload and find the same words in History and the rack. Ask “Which wine did I describe as silky?” using your own descriptor, then check the corresponding wine and stock.
- Ask “Which grapes do I have the most bottles of?” Compare the leading counts with the rack’s varietal filter.
- Ask “Pick a rich red under $100” and check the price and source against its bottle details. Ask “What is my cellar worth?” and check that the total includes only bottles with a current value and states the coverage.
- Ask “How many Rutherford bottles do I have, and where are they?” Compare the on-hand total and locations with a Rutherford search in the rack. Open one of the bottle links.
- Ask “Pick a Cab Franc I actually own for dinner, and tell me where to grab it.” Open the suggested bottle and compare the quantity and storage location. **Pair with dinner** starts a draft you can finish with the meal.
- Select **Usage remaining**. It shows the Worker’s $5 monthly allowance, cost recorded from Responses, and any unsettled reservations. It does not read the API organization’s grant balance.

The Worker allows five questions per minute for the existing shared cellar account. It reserves spend in a Durable Object before each generation and settles from reported input, cached input, and output tokens. Its allowance resets each calendar month in UTC. If generation may have been billed and usage is unavailable, its reservation remains held for that month. The project hard limit covers activity outside this Worker and applies subject to OpenAI’s billing enforcement delay.

Run `npm run test:cellar` to exercise the Worker in a local Cloudflare runtime with fixture inventory and simulated OpenAI responses. The tests use no API credits.
