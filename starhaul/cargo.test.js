import test from "node:test";
import assert from "node:assert/strict";
import { cargoRows, saleRoutes } from "./cargo.js";
import { cargoPanel, cargoSummary, marketNames } from "./cargo-panel.js";
import { newPlayer, newWorld, view } from "./game.js";
import { buyCargo, sellCargo } from "./ledger.js";

const now = Date.UTC(2027, 2, 15);
const report = (stock) => ({ method: "scan", at: now - 86_400_000, stock });

test("the hold averages remaining units without pricing legacy stock at zero", () => {
  const p = newPlayer();
  assert.deepEqual(cargoRows(p), []);
  p.cargo[1] = 2;
  p.cargo[3] = 1;
  buyCargo(p, now, "Port", 0, [70, 72, 75]);
  buyCargo(p, now, "Trading post", 0, [81, 81]);
  sellCargo(p, now, "Port", 0, 1, 85);
  buyCargo(p, now, "Port", 1, [42, 44]);
  assert.deepEqual(
    cargoRows(p).map(({ good, qty, known, average, cost }) => [good, qty, known, average, cost]),
    [
      [0, 4, 4, 77.25, 309],
      [1, 4, 2, 43, null],
      [3, 1, 0, null, null],
    ],
  );
  assert.equal(saleRoutes(view(p, newWorld(), now), 1).here, null);
});

test("last reports rank the best mix by profit per turn, separate local sales and support a single good", () => {
  const p = newPlayer();
  for (const [good, price] of [50, 50, 130].entries()) buyCargo(p, now, "Port", good, [price, price, price]);
  p.intel = {
    2: report([155, 53, 82, 118]),
    5: report([54, 151, 115, 74]),
    7: report([130, 89, 48, 147]),
  };
  const state = view(p, newWorld(), now);
  const before = structuredClone(state);
  const { here, routes } = saleRoutes(state);
  assert.deepEqual([here.id, here.turns, here.profit, here.perTurn], [1, 0, 292, null]);
  assert.deepEqual(
    routes.map(({ id, turns, profit, perTurn }) => [id, turns, profit, perTurn]),
    [
      [2, 2, 265, 132.5],
      [5, 2, 243, 121.5],
      [7, 4, 369, 92.25],
    ],
  );
  assert.deepEqual(
    saleRoutes(state, 0).routes.map((r) => r.id),
    [5, 7, 2],
  );
  assert.deepEqual(
    saleRoutes(state, 1).routes.map((r) => r.id),
    [2, 7],
  );
  assert.equal(saleRoutes(state, 1).here, null);
  assert.deepEqual(state, before);
});

test("suggestions honor declining prices, FIFO, free units, warehouse space and unknown costs", () => {
  const p = newPlayer();
  p.cargo[3] = 1;
  buyCargo(p, now, "Port", 3, [10]);
  buyCargo(p, now, "Port", 0, [100, 40, 60, 102]);
  buyCargo(p, now, "Port", 1, [0, 0, 0]);
  p.intel = {
    3: report([100, 208, 65, 50]),
    4: report([210, 210, 65, 50]),
  };
  const state = view(p, newWorld(), now);
  const { routes } = saleRoutes(state);
  assert.deepEqual(
    routes.map((r) => r.id),
    [3],
  );
  assert.deepEqual(
    routes[0].items.map(({ good, qty, cost, total, profit }) => [good, qty, cost, total, profit]).sort(),
    [
      [0, 3, 200, 241, 41],
      [1, 2, 0, 37, 37],
    ],
  );
  assert.deepEqual(saleRoutes(state, 3).routes, []);
});

test("only charted routes reach a quoted port, with ship-specific jump costs and wormhole fees", () => {
  const p = newPlayer();
  p.sector = 8;
  p.mapped = [8, 588, 589, 808, 658];
  p.intel = {
    588: { method: "probe", at: now, enemy: "Marauder" },
    658: report([20, 75, 76, 77]),
    808: report([100, 75, 76, 77]),
  };
  buyCargo(p, now, "Port", 0, [40]);
  for (const [ship, expected] of [
    [1, 5],
    [2, 11],
  ]) {
    p.ship = ship;
    const state = view(p, newWorld(), now);
    const { routes } = saleRoutes(state);
    assert.deepEqual(
      routes.map((r) => r.id),
      [808],
    );
    assert.equal(routes[0].turns, expected);
    assert.equal(routes[0].raider, true);
    assert.equal(routes[0].perTurn, 41 / expected);
    assert.deepEqual(saleRoutes({ ...state, chart: [8, 589, 808, 658] }).routes, []);
    assert.deepEqual(saleRoutes({ ...state, chart: [8, 588, 589, 658] }).routes, []);
  }
});

test("cargo, ship and market show remaining cost and link to a dated estimate without selling", () => {
  const p = newPlayer();
  buyCargo(p, now, "Port", 0, [55, 56]);
  p.intel = { 5: report([54, 151, 115, 74]) };
  const state = view(p, newWorld(), now);
  const plan = saleRoutes(state);
  const html = cargoPanel(state, plan, null, true);
  assert.match(html, /55\.5 cr/);
  assert.match(html, /Paid 111 cr/);
  assert.match(html, /data-do="reviewcargo-0"/);
  assert.match(html, /data-do="sector-5"/);
  assert.match(html, /Scan · Guest · 1d ago/);
  assert.match(html, /cr\/turn/);
  assert.doesNotMatch(html, /data-do="(jump|confirm|sell)"/);
  assert.match(cargoSummary(p), /Avg 55\.5 cr/);
  assert.match(marketNames(p)[0], /Avg 55\.5 cr/);
  assert.doesNotMatch(marketNames(p)[1], /Avg/);
  assert.deepEqual(p.cargo, [2, 0, 0, 0]);
});
