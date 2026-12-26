// Keep one paid price per unit, oldest first. Holds and post inventories are
// bounded. A missing price in an older save is unknown, never a free unit.
export const tradeLimit = 60;
const inventory = (holder) => holder.cargo ?? holder.stock;
export function costs(holder, good) {
  const qty = inventory(holder)[good];
  const prices = holder.cargoCosts?.[good];
  return prices?.length === qty ? prices : Array(qty).fill(null);
}

function replace(holder, good, prices) {
  // A projected post can share the saved post's arrays until its first sale.
  const next = holder.cargoCosts?.slice() ?? inventory(holder).map(() => []);
  next[good] = prices;
  holder.cargoCosts = next;
  inventory(holder)[good] = prices.length;
}

export function loadCargo(holder, good, prices) {
  replace(holder, good, costs(holder, good).concat(prices));
}

export function unloadCargo(holder, good, qty) {
  const prices = costs(holder, good);
  replace(holder, good, prices.slice(qty));
  return prices.slice(0, qty);
}

const sum = (prices) => prices.reduce((total, price) => total + price, 0);

export function saleFigures(holder, good, qty, total) {
  const prices = costs(holder, good).slice(0, qty);
  if (prices.length !== qty || !prices.every(Number.isFinite)) return { cost: null, profit: null };
  const cost = sum(prices);
  return { cost, profit: total - cost };
}

export function resultLabel(profit) {
  if (profit == null) return "Cost unknown";
  if (!profit) return "Break-even · 0 cr";
  return (profit > 0 ? "Profit +" : "Loss −") + Math.abs(profit).toLocaleString("en-US") + " cr";
}

function record(p, entry) {
  (p.trades ??= []).unshift({ sector: p.sector, ...entry });
  if (p.trades.length > tradeLimit) p.trades.length = tradeLimit;
}

// The caller has already validated the order and settled the credits.
export function buyCargo(p, at, source, good, prices) {
  loadCargo(p, good, prices);
  const total = sum(prices);
  record(p, { at, source, good, side: "buy", qty: prices.length, total, cost: total, profit: null });
}

export function sellCargo(p, at, source, good, qty, total) {
  const figures = saleFigures(p, good, qty, total);
  unloadCargo(p, good, qty);
  record(p, { at, source, good, side: "sell", qty, total, ...figures });
  return " " + resultLabel(figures.profit) + ".";
}
