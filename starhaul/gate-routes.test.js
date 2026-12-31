import test from "node:test";
import assert from "node:assert/strict";
import { apply, newPlayer, newWorld, plotFlight, ships, view } from "./game.js";
import { purchaseRoutes, routeThreats, saleRoutes } from "./cargo.js";
import { buyCargo } from "./ledger.js";
import { serviceDestination } from "./services.js";

const now = Date.UTC(2032, 0, 1);
const pilot = (sector, ship = 0) => ({ ...newPlayer(), ship, sector, visited: [sector], mapped: [sector] });

function linked(...pairs) {
  const w = newWorld();
  for (const [a, b] of pairs) {
    for (const key of [a, b])
      w.planets[key] = {
        name: "Colony " + key,
        owner: "Guest",
        gate: key === a ? b : a,
        at: now,
        citadel: 3,
        farms: 0,
        factories: 0,
        population: 100,
        cash: 0,
      };
  }
  return w;
}

function course(p, w, to) {
  const state = view(p, w, now);
  return plotFlight(p, to, state.chart, state.gates);
}

const travel = (to, turns, jumps) => ({ type: "travel", via: true, to, turns, jumps });

test("a ship changes planets in a hub without changing sectors or paying a jump surcharge", () => {
  for (const ship of ships.keys()) {
    const p = pilot(10, ship);
    const w = linked([10, 808], [808 + 1024, 43]);
    assert.deepEqual(course(p, w, 43), {
      path: [10, 808, 43],
      turns: 6,
      crossings: 2,
      gateLegs: { 808: { from: 10, to: 808 }, 43: { from: 1832, to: 43 } },
    });
    apply(p, w, travel(43, 6, 2), now);
    assert.equal(p.sector, 43);
    assert.equal(p.spent, 6);
    assert.deepEqual(p.visited, [10, 808, 43]);
    apply(p, w, travel(10, 6, 2), now);
    assert.equal(p.sector, 10);
    assert.equal(p.spent, 12);
  }
});

test("normal lanes and natural wormholes compete with planetary links on the same route", () => {
  const adjacent = [{ a: 10, b: 11 }];
  const nearby = [{ a: 10, b: 12 }];
  const parallel = [{ a: 8, b: 588 }];
  for (const [ship, { turns }] of ships.entries()) {
    assert.deepEqual(plotFlight(pilot(10, ship), 11, [10, 11], adjacent), {
      path: [10, 11],
      turns,
      crossings: 0,
    });
    const flight = plotFlight(pilot(10, ship), 12, [10, 11, 12], nearby);
    assert.equal(flight.turns, Math.min(2 * turns, 3));
    assert.equal(!!flight.gateLegs, turns > 1);
    const crossing = plotFlight(pilot(8, ship), 588, [8, 588], parallel);
    assert.equal(crossing.turns, Math.min(turns + 1, 3));
    assert.equal(crossing.crossings, 1);
    assert.equal(!!crossing.gateLegs, turns > 2);
  }
});

test("a freighter can mix planetary, natural and ordinary travel with precise turn accounting", () => {
  const p = pilot(10, 2);
  const w = linked([10, 808]);
  p.mapped.push(589, 588, 8);
  assert.deepEqual(course(p, w, 8), {
    path: [10, 808, 589, 588, 8],
    turns: 14,
    crossings: 3,
    gateLegs: { 808: { from: 10, to: 808 } },
  });
  apply(p, w, travel(8, 14, 4), now);
  assert.equal(p.sector, 8);
  assert.equal(p.spent, 14);
});

test("autopilot stops for a hostile at a planetary exit and charges only for the transit", () => {
  const p = pilot(808);
  const w = linked([808, 9]);
  p.mapped.push(10);
  assert.equal(course(p, w, 10).turns, 5);
  apply(p, w, travel(10, 5, 2), now);
  assert.equal(p.sector, 9);
  assert.equal(p.spent, 3);
  assert.ok(view(p, w, now).hostile);
});

test("capturing one endpoint changes autopilot, trade and service directions only for the affected direction", () => {
  const p = pilot(10);
  p.intel = { 808: { at: now, method: "probe", stock: [0, 0, 0, 0] } };
  buyCargo(p, now, "Port", 1, [15]);
  const w = linked([10, 808], [10 + 1024, 347]);
  w.planets[808].owner = "Vega";
  w.planets[347].owner = "Vega";
  const before = view(p, w, now);
  assert.equal(purchaseRoutes(before).find((r) => r.id === 808).turns, 3);
  assert.equal(saleRoutes(before).routes.find((r) => r.id === 808).turns, 3);
  assert.equal(serviceDestination(before, "base").id, 347);
  assert.deepEqual(course(pilot(808), w, 10).path, []);
  assert.deepEqual(plotFlight(p, 808, [10], before.gates).path, []);
  for (const key of [808, 347]) w.planets[key].owner = "Guest";
  for (const key of [10, 1034]) w.planets[key].owner = "Vega";
  const after = view(p, w, now);
  assert.ok(after.chart.includes(808));
  assert.deepEqual(purchaseRoutes(after), []);
  assert.deepEqual(saleRoutes(after).routes, []);
  assert.equal(serviceDestination(after, "base"), null);
  const saved = structuredClone([p, w]);
  assert.throws(() => apply(p, w, travel(808, 3, 1), now));
  assert.deepEqual([p, w], saved);
  assert.deepEqual(course(pilot(808), w, 10).path, [808, 10]);
});

test("boss sightings warn about transit routes until replaced by a newer clear survey", () => {
  const p = pilot(10);
  p.intel = { 808: { at: now - 1000, method: "probe", stock: [0, 0, 0, 0] } };
  p.mapped.push(808);
  const state = view(p, newWorld(), now);
  state.gates = [{ a: 10, b: 808 }];
  state.bossReports = [{ sector: 808, at: now - 500 }];
  assert.equal(routeThreats(state).has(808), true);
  assert.equal(purchaseRoutes(state)[0].raider, true);
  state.intel[808] = { at: now, method: "scan", enemy: null };
  assert.equal(routeThreats(state).has(808), false);
  assert.equal(purchaseRoutes(state)[0].raider, undefined);
});
