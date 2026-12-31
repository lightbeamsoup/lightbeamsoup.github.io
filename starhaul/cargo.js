import { capacity, cargoCount, sectors, ships, portCapacity, unitPrices } from "./game.js?v=15";
import { costs } from "./ledger.js?v=12";
import { courseTree } from "./courses.js?v=15";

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

export function maxSale(state, good) {
  const { player, markets } = state;
  const item = markets[player.sector]?.[good];
  if (!item || state.hostile) return null;
  return bestSale(item, good, costs(player, good));
}

export function saleRoutes(state, good = null) {
  const { player } = state;
  const loads = [];
  for (const [i, qty] of player.cargo.entries()) {
    if (qty && (good === null || good === i)) loads.push([i, costs(player, i)]);
  }
  if (!loads.length) return { here: null, routes: [] };
  return rankPorts(state, (quotes) =>
    loads.map(([i, prices]) => quotes[i] && bestSale(quotes[i], i, prices)).filter(Boolean),
  );
}

// A boss report is a warning even on a never-visited route. A more recent
// local observation, scan or relay can show that the sector has cleared.
export function routeThreats(state) {
  const threats = new Set(state.threats);
  for (const { sector, at } of state.bossReports ?? []) {
    const report = state.intel?.[sector];
    if (!report || report.at < at) threats.add(sector);
  }
  return threats;
}

function rankPorts(state, itemsFor, remoteOnly = false) {
  const { player, markets, chart } = state;
  const result = { here: null, routes: [] };
  // One traversal for all known ports, including mapped wormhole exits.
  // Read the pilot's own market snapshots only. Never age stock forward.
  const { times, previous } = courseTree(
    sectors,
    player.sector,
    chart,
    ships[player.ship].turns,
    undefined,
    state.gates,
  );
  const threats = routeThreats(state);
  for (const [id, turns] of times) {
    const quotes = markets[id];
    if (!quotes || (remoteOnly && !turns)) continue;
    const items = itemsFor(quotes);
    if (!items.length) continue;
    const profit = items.reduce((sum, sale) => sum + sale.profit, 0);
    const cost = items.reduce((sum, sale) => sum + sale.cost, 0);
    const offer = { id, turns, profit, cost, perTurn: turns ? profit / turns : null, items };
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

const skip = { qty: 0, cost: 0, profit: 0 };

// Old units of this commodity must sell first. Deduct the best profit the
// pilot could earn there without buying anything, including the option to hold.
function purchaseChoices({ good, aboard, asks }, destination) {
  const choices = [skip];
  if (!destination) return choices;
  const limit = Math.min(asks.length, portCapacity - destination.stock - aboard.length);
  if (limit < 1) return choices;
  const bids = unitPrices(destination, good, aboard.length + limit, false);
  let total = 0,
    cost = 0,
    prior = 0,
    baseline = 0;
  for (const [i, paid] of aboard.entries()) {
    total += bids[i];
    prior += bids[i] - paid;
    baseline = Math.max(baseline, prior);
  }
  let profit = prior - baseline;
  for (let i = 0; i < limit; i++) {
    const bid = bids[aboard.length + i];
    // Subsequent asks can only increase and bids can only fall.
    if (bid <= asks[i]) break;
    total += bid;
    cost += asks[i];
    profit += bid - asks[i];
    if (profit > 0) choices.push({ good, qty: i + 1, cost, profit, total, sellQty: aboard.length + i + 1 });
  }
  return choices;
}

// Every public port exports two goods. Choices increase in both cost and
// profit. Each larger first order can only shrink the affordable second one.
function bestLoad([first, second = [skip]], space, credits) {
  let j = second.length - 1;
  let best = [],
    profit = 0,
    cost = 0;
  for (const left of first) {
    while (j >= 0 && (left.qty + second[j].qty > space || left.cost + second[j].cost > credits)) j--;
    if (j < 0) break;
    const right = second[j];
    const gain = left.profit + right.profit;
    const spend = left.cost + right.cost;
    if (gain > profit || (gain === profit && spend < cost)) {
      profit = gain;
      cost = spend;
      best = [left, right].filter((item) => item.qty);
    }
  }
  return best;
}

export function purchaseRoutes(state) {
  const { player, markets, hostile } = state;
  const market = markets[player.sector];
  const space = capacity(player) - cargoCount(player);
  if (!market || hostile || space < 1) return [];
  const exports = [];
  for (const [good, item] of market.entries()) {
    if (!item || item.buy == null || !item.stock || item.buy > player.credits) continue;
    const aboard = costs(player, good);
    if (!aboard.every(Number.isFinite)) continue;
    const asks = unitPrices(item, good, Math.min(space, item.stock), true);
    exports.push({ good, aboard, asks });
  }
  if (!exports.length) return [];
  return rankPorts(
    state,
    (quotes) => {
      const options = exports.map((load) => purchaseChoices(load, quotes[load.good]));
      return bestLoad(options, space, player.credits);
    },
    true,
  ).routes;
}
