import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  fuelCost,
  hasPort,
  newPlayer,
  newWorld,
  resupplyCost,
  scannerPrice,
  sectors,
  turnsLeft,
  view,
} from "./game.js";
import { checkService, port, rescueCost } from "./ports.js?v=7";

const now = Date.UTC(2030, 1, 1);
const flight = (sector, fields = {}) => {
  const p = Object.assign(newPlayer(), { sector }, fields);
  const w = newWorld();
  const act = (type, data = {}) => apply(p, w, { type, ...data }, now);
  return { p, w, act };
};

test("specialists divide services, with fuel, repair and trade at every port", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(port), ["hub", "yard", "trade", "base", "trade", null, "trade"]);
  for (const { id } of sectors.slice(1)) {
    const kind = port(id);
    assert.equal(!!kind, hasPort(id));
    for (const [type, allowed] of [
      ["refuel", !!kind],
      ["repair", !!kind],
      ["ship", kind === "hub" || kind === "yard"],
      ["upgrade", kind === "hub" || kind === "yard"],
      ["torpedo", kind === "hub" || kind === "base"],
      ["stock", kind === "hub" || kind === "base"],
    ]) {
      if (allowed) checkService(id, type);
      else assert.throws(() => checkService(id, type));
    }
  }
  for (const id of [1, 2, 3, 4]) {
    const { p, w, act } = flight(id, { fuel: 25, hull: 39 });
    act("refuel");
    act("repair");
    assert.deepEqual([p.fuel, p.hull], [100, 100]);
    const market = view(p, w, now).markets[id];
    const good = market.findIndex((item) => item.buy !== null);
    const item = market[good];
    act("buy", { qty: 1, good, price: item.buy, stock: item.stock });
    assert.equal(p.cargo[good], 1);
  }
});

test("no ship transfers or scanner fittings outside a yard, no military orders outside a base", () => {
  for (const id of [2, 3, 4, 6]) {
    const { p, w, act } = flight(id, { fuel: 0, hull: 78, hangar: [0, 1] });
    const before = structuredClone([p, w]);
    if (id !== 2) {
      assert.throws(() => act("ship", { index: 1 }), /shipyard/);
      assert.throws(() => act("upgrade", { part: "scanner" }), /shipyard/);
      assert.throws(() => act("upgrade", { part: "drive" }), /shipyard/);
    }
    if (id !== 4) {
      assert.throws(() => act("torpedo"), /base/);
      assert.throws(() => act("stock", { unit: "probes", qty: 1 }), /base/);
    }
    if (id === 6) {
      assert.throws(() => act("refuel"), /port/);
      assert.throws(() => act("repair"), /port/);
    }
    assert.deepEqual([p, w], before);
  }
  const { p, act } = flight(2, { credits: scannerPrice });
  act("upgrade", { part: "scanner" });
  assert.equal(p.scanner, true);
  assert.equal(p.credits, 0);
  assert.throws(() => act("upgrade", { part: "scanner" }));
});

test("military stock charges only the listed price and enforces each cargo limit", () => {
  for (const [unit, price, cap] of [
    ["fighters", 350, 12],
    ["mines", 40, 12],
    ["bombs", 6000, 3],
    ["probes", 250, 8],
  ]) {
    const { p, w, act } = flight(4, { credits: 30_000 });
    const qty = cap - p[unit];
    const before = structuredClone([p, w]);
    for (const q of [qty + 1, -1, 0, 2.5, "1", Number.MAX_SAFE_INTEGER])
      assert.throws(() => act("stock", { unit, qty: q }));
    for (const bad of ["credits", "__proto__", "constructor", [unit]])
      assert.throws(() => act("stock", { unit: bad, qty: 1 }));
    assert.deepEqual([p, w], before);
    act("stock", { unit, qty, price: 0 });
    assert.equal(p.credits, 30000 - qty * price);
    assert.equal(p[unit], cap);
    assert.throws(() => act("stock", { unit, qty: 1 }));
  }
  const { p, act } = flight(4, { credits: 5999 });
  assert.throws(() => act("stock", { unit: "bombs", qty: 1, price: 1 }));
  assert.equal(p.bombs, 0);
  assert.equal(p.credits, 5999);
});

test("emergency fuel fills exactly a single jump, caps payment and never buys turns", () => {
  for (const id of [1, 6, 9])
    for (const credits of [0, 1, 50, 450, 500, 10000]) {
      const { p, act } = flight(id, { credits, fuel: 2, day: dayOf(now), spent: daily });
      const missing = fuelCost(p) - p.fuel;
      if (hasPort(id) && credits >= resupplyCost(p)) {
        assert.equal(rescueCost(p), null);
        assert.throws(() => act("rescue"));
        continue;
      }
      const price = Math.min(credits, missing * 5 + (hasPort(id) ? 0 : 100));
      assert.equal(rescueCost(p), price);
      act("rescue", { qty: 100, cost: 0 });
      assert.equal(p.fuel, fuelCost(p));
      assert.equal(p.credits, credits - price);
      assert.equal(turnsLeft(p, now), 0);
      assert.equal(rescueCost(p), null);
      assert.throws(() => act("rescue"));
      assert.throws(() => act("jump", { to: sectors[id].links[0] }), /turns/);
      assert.equal(p.fuel, fuelCost(p));
    }
});

test("hull plating on an older ship reduces raider damage and caps at three levels", () => {
  const { p, w, act } = flight(2, { credits: 28000 });
  delete p.plating;
  const damage = () => view({ ...p, sector: 9 }, w, now).hostile.damage;
  const original = damage();
  for (let level = 1; level <= 3; level++) {
    act("upgrade", { part: "plating" });
    assert.equal(damage(), original - 2 * level);
  }
  assert.throws(() => act("upgrade", { part: "plating" }), /maximum/);
  assert.equal(p.credits, 0);
  act("jump", { to: 1 });
  act("jump", { to: 4 });
  act("jump", { to: 9 });
  act("fight");
  assert.equal(p.hull, 100 - original + 6);
});

test("older pilots get live coverage from existing installations without scouting", () => {
  const { p, w, act } = flight(4);
  act("jump", { to: 8 });
  act("found", { name: "Antares" });
  act("outpost", { op: "build", target: 8 });
  act("jump", { to: 4 });
  delete p.relays;
  delete p.intel;
  delete p.scouted;
  const state = view(p, w, now);
  assert.deepEqual(state.unreportedSites, []);
  assert.deepEqual(state.player.colonies, [8]);
  assert.deepEqual(state.coverage.active, [8]);
  assert.equal(state.intel[8].method, "relay");
  assert.deepEqual(state.intel[8].sources, { colony: true, post: true });
  assert.equal(state.planets[8].name, "Antares");
  assert.equal(state.outposts[8].cash, 0);
  assert.ok(state.markets[8]);
  assert.equal(p.intel, undefined);
  assert.equal(state.intel[9], undefined);
});
