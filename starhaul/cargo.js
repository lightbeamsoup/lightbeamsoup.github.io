import { sectors, ships, portCapacity, unitPrices } from "./game.js?v=12";
import { costs } from "./ledger.js?v=12";
import { courseTree } from "./courses.js?v=12";

export function cargoRows(player) {
  const rows = [];
  for (const [good, qty] of player.cargo.entries()) {
    if (!qty) continue;
    const prices = costs(player, good).filter(Number.isFinite);
    const known = prices.length;
    const sum = prices.reduce((total, price) => total + price, 0);
    rows.push({ good, qty, known, average: known ? sum / known : null, cost: known === qty ? sum : null });
  }
  return rows;
}

// A port pays less for each additional unit. Test every feasible quantity
// against the same oldest-first purchase costs used by the sale receipt.
// Later units may be cheaper, so a single unprofitable unit needn't end a sale.
function bestSale(item, good, prices) {
  const limit = Math.min(prices.length, portCapacity - item.stock);
  if (limit < 1) return null;
  const bids = unitPrices(item, good, limit, false);
  let total = 0,
    cost = 0,
    best = null;
  for (const [i, bid] of bids.entries()) {
    if (!Number.isFinite(prices[i])) break;
    cost += prices[i];
    total += bid;
    const profit = total - cost;
    if (profit > (best?.profit ?? 0)) best = { good, qty: i + 1, cost, total, profit };
  }
  return best;
}

export function saleRoutes(state, good = null) {
  const { player, markets, chart } = state;
  const loads = [];
  for (const [i, qty] of player.cargo.entries()) {
    if (qty && (good === null || good === i)) loads.push([i, costs(player, i)]);
  }
  const result = { here: null, routes: [] };
  if (!loads.length) return result;

  // One traversal for all known ports, including mapped wormhole exits.
  // Read the pilot's own market snapshots only. Never age stock forward.
  const { times, previous } = courseTree(sectors, player.sector, chart, ships[player.ship].turns);
  const threats = new Set(state.threats);
  for (const [id, turns] of times) {
    const quotes = markets[id];
    if (!quotes) continue;
    const items = [];
    for (const [i, prices] of loads) {
      const sale = quotes[i] && bestSale(quotes[i], i, prices);
      if (sale) items.push(sale);
    }
    if (!items.length) continue;
    const profit = items.reduce((sum, sale) => sum + sale.profit, 0);
    const offer = { id, turns, profit, perTurn: turns ? profit / turns : null, items };
    if (!turns) result.here = offer;
    else {
      for (let stop = id; stop !== player.sector; stop = previous.get(stop)) {
        if (threats.has(stop)) {
          offer.raider = true;
          break;
        }
      }
      result.routes.push(offer);
    }
  }
  result.routes.sort((a, b) => b.perTurn - a.perTurn || b.profit - a.profit || a.id - b.id);
  return result;
}
