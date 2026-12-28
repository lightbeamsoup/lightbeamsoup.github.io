import test from "node:test";
import assert from "node:assert/strict";
import { maxSale, purchaseRoutes } from "./cargo.js";
import { maxSaleButton, plannerPanel } from "./planner.js";
import { apply, capacity, newPlayer, newWorld, portCapacity, totalPrice, view } from "./game.js";
import { buyCargo } from "./ledger.js";

const now = Date.UTC(2027, 2, 15);
const report = (stock) => ({ method: "scan", at: now - 86_400_000, stock });

test("Max profit sells 10 of 15 crystals and the receipt matches the estimate", () => {
  const p = newPlayer();
  const w = newWorld();
  buyCargo(p, now, "Trading post", 3, [...Array(10).fill(341), ...Array(5).fill(342)]);
  const state = view(p, w, now);
  const offer = maxSale(state, 3);
  assert.deepEqual(offer, { good: 3, qty: 10, cost: 3410, total: 3506, profit: 96 });
  assert.equal(maxSale({ ...state, hostile: true }, 3), null);
  const { sell: price, stock } = state.markets[1][3];
  apply(p, w, { type: "sell", good: 3, qty: offer.qty, price, stock }, now);
  assert.equal(p.cargo[3], 5);
  assert.equal(p.trades[0].profit, offer.profit);
  assert.equal(maxSale(view(p, w, now), 3), null);
});

test("Max profit respects unknown costs, warehouse space and later cheaper lots", () => {
  const p = newPlayer();
  p.cargo[1] = 1;
  buyCargo(p, now, "Port", 1, [0]);
  buyCargo(p, now, "Port", 0, [40, 0, 0]);
  const w = newWorld();
  w.ports[1] = [{ stock: portCapacity - 2, at: now }];
  const state = view(p, w, now);
  assert.equal(maxSale(state, 1), null);
  assert.equal(maxSale(state, 0).qty, 2);
});

// Compare against every legal ore/provisions order, including buying nothing.
function exhaustiveProfit(source, destination, slots, credits) {
  let best = 0;
  const limit = (good) => Math.min(slots, source[good].stock, portCapacity - destination[good].stock);
  for (let ore = 0; ore <= limit(0); ore++) {
    for (let food = 0; food <= limit(1) && food + ore <= slots; food++) {
      const spend = totalPrice(source[0], 0, ore, true) + totalPrice(source[1], 1, food, true);
      if (spend > credits) continue;
      const revenue = totalPrice(destination[0], 0, ore, false) + totalPrice(destination[1], 1, food, false);
      best = Math.max(best, revenue - spend);
    }
  }
  return best;
}

test("the best mixed load matches exhaustive orders with tight budgets and limited space", () => {
  const p = newPlayer();
  p.intel = { 2: report([45, 65, 5, 5]) };
  for (const [slots, credits] of [
    [30, 333],
    [30, 599],
    [8, 488],
    [8, 777],
    [30, 2200],
    [30, 46],
    [0, 1200],
  ]) {
    p.cargo[2] = capacity(p) - slots;
    p.credits = credits;
    const state = view(p, newWorld(), now);
    const source = state.markets[1];
    const destination = state.markets[2];
    const best = exhaustiveProfit(source, destination, slots, credits);
    const routes = purchaseRoutes(state);
    assert.equal(routes.length, best > 0 ? 1 : 0);
    if (!best) continue;
    const [route] = routes;
    assert.equal(route.profit, best);
    assert.equal(route.perTurn, best / 2);
    assert.ok(route.cost <= credits);
    assert.ok(route.items.reduce((sum, item) => sum + item.qty, 0) <= slots);
    assert.equal(
      route.cost,
      route.items.reduce((sum, item) => sum + item.cost, 0),
    );
    for (const { good, qty, cost, profit } of route.items) {
      assert.equal(cost, totalPrice(source[good], good, qty, true));
      assert.equal(profit, totalPrice(destination[good], good, qty, false) - cost);
    }
    if (credits === 488) {
      assert.deepEqual(route.items.map(({ good, qty }) => [good, qty]).sort(), [
        [0, 3],
        [1, 5],
      ]);
    }
  }
});

test("rank charted ports by one-way profit per turn using the last reports without changing state", () => {
  const p = newPlayer();
  p.intel = {
    2: report([45, 65, 5, 5]),
    3: report([210, 210, 0, 0]),
    7: report([25, 30, 4, 4]),
  };
  const state = view(p, newWorld(), now);
  const before = structuredClone(state);
  assert.deepEqual(
    purchaseRoutes(state).map(({ id, turns, profit, perTurn }) => [id, turns, profit, perTurn]),
    [
      [2, 2, 564, 282],
      [7, 4, 899, 224.75],
    ],
  );
  assert.deepEqual(purchaseRoutes({ ...state, chart: [1, 7] }), []);
  assert.deepEqual(purchaseRoutes({ ...state, hostile: true }), []);
  assert.deepEqual(state, before);
});

test("extra profit accounts for old cargo sold first and the profit available without buying", () => {
  const p = newPlayer();
  p.intel = { 2: report([45, 210, 0, 0]) };
  p.cargo[2] = capacity(p) - 4;
  buyCargo(p, now, "Port", 0, [40, 120]);
  const state = view(p, newWorld(), now);
  const [route] = purchaseRoutes(state);
  // Selling just the first unit earns 68. To sell the two new units, the
  // pilot must also sell the second unit at a loss.
  const revenue = totalPrice(state.markets[2][0], 0, 4, false);
  assert.equal(route.profit, revenue - 160 - 162 - 68);
  assert.equal(route.items[0].qty, 2);
  assert.equal(route.cost, 162);
  p.cargoCosts[0][1] = null;
  assert.deepEqual(purchaseRoutes(view(p, newWorld(), now)), []);
});

test("the sale shortcut keeps extra units on a profit tie and disables for a losing sale", () => {
  const p = newPlayer();
  const w = newWorld();
  const ore = view(p, w, now).markets[1][0];
  const secondBid = totalPrice(ore, 0, 2, false) - ore.sell;
  buyCargo(p, now, "Port", 0, [ore.sell - 8, secondBid, secondBid + 20]);
  const sale = maxSale(view(p, w, now), 0);
  assert.equal(sale.qty, 1);
  assert.match(maxSaleButton(sale, p, 0), /Sell 1 of 3.*\+8 cr/);
  apply(p, w, { type: "sell", good: 0, qty: 1, price: ore.sell, stock: ore.stock }, now);
  assert.equal(maxSale(view(p, w, now), 0), null);
  assert.match(maxSaleButton(null, p, 0), /disabled.*No profitable sale/);
});

test("plans show report age, order review and a free route preview, including a previously chosen port", () => {
  const p = newPlayer();
  p.intel = { 2: report([45, 65, 5, 5]) };
  const state = view(p, newWorld(), now);
  const [route] = purchaseRoutes(state);
  const html = plannerPanel(state, [route]);
  assert.match(html, /Scan · Guest · 1d ago/);
  assert.match(html, /282 cr\/turn/);
  assert.match(html, /data-do="planbuy-2-/);
  assert.match(html, /data-do="sector-2"/);
  assert.doesNotMatch(html, /data-do="(jump|buy|confirm)"/);
  const plans = [3, 4, 5, 6, 7, 8, 2].map((id) => ({ ...route, id }));
  const afterOrder = plannerPanel(state, plans, 2);
  assert.match(afterOrder, /Planned destination/);
  assert.match(afterOrder, /data-do="planbuy-2-/);
  assert.doesNotMatch(afterOrder, /data-do="planbuy-8-/);
});
