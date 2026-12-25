import assert from "node:assert/strict";
import test from "node:test";
import { buildCost, planetAction, planetView } from "./colonies.js";

const cycle = 20 * 60_000;
const start = 1_800_000_000_000;

function pilot() {
  return {
    sector: 8,
    mapped: [1, 8],
    colonies: [],
    torpedoes: 1,
    passengers: 0,
    credits: 12500,
    fuel: 100,
    hull: 100,
    cargo: [4, 4, 2, 1],
  };
}

function colony() {
  const p = pilot(),
    w = { planets: {} };
  const act = (action, cycles = 0) => planetAction(p, w, action, start + cycles * cycle, "Nova");
  const view = (cycles) => planetView(p, w, start + cycles * cycle)[8];
  act({ type: "found", name: " Eden  Prime ", owner: "Other", sector: 9 });
  return { p, w, act, view };
}

test("a Seed torpedo founds one shared planet outside the core using the server identity", () => {
  const { p, w, act, view } = colony();
  assert.deepEqual(p.colonies, [8]);
  assert.equal(p.torpedoes, 0);
  assert.deepEqual(view(0), {
    name: "Eden Prime",
    worldClass: "temperate",
    owner: "Nova",
    population: 100,
    capacity: 250,
    cash: 0,
    fuel: 0,
    fuelCapacity: 0,
    treasury: 400,
    defense: { fighters: 0, mines: 0, protectedUntil: 0 },
    growth: 2,
    income: 3,
    farms: 0,
    factories: 0,
    citadel: 0,
  });
  const other = pilot();
  planetAction(other, w, { type: "found", name: "Mine" }, start, "Comet");
  assert.equal(other.torpedoes, 0);
  assert.deepEqual(other.colonies, [1032]);
  assert.equal(w.planets[8].owner, "Nova");
  assert.equal(w.planets[1032].owner, "Comet");
  assert.deepEqual(planetView({ mapped: [1, 7] }, w, start), {});
  p.sector = 9;
  assert.throws(() => act({ type: "found", name: "Frontier" }));
  act({ type: "torpedo", price: 0 });
  assert.equal(p.credits, 9000);
  assert.equal(p.torpedoes, 1);
  p.sector = 7;
  assert.throws(() => act({ type: "found", name: "Frontier" }));
  p.sector = 1024;
  for (const name of [null, {}, " ", "A", "<b>", "-Alpha", "A".repeat(25), "Nova\nCity"])
    assert.throws(() => act({ type: "found", name }));
  assert.equal(p.torpedoes, 1);
  act({ type: "found", name: "Frontier-9" });
  assert.deepEqual(p.colonies, [8, 1024]);
  assert.equal(w.planets[1024].owner, "Nova");
  p.credits = 3499;
  assert.throws(() => act({ type: "torpedo" }));
  assert.equal(p.torpedoes, 0);
});

test("production survives time away, keeps partial cycles and caps growth and cash", () => {
  const { p, w, act, view } = colony();
  const fresh = structuredClone(w);
  assert.equal(view(0.99).cash, 0);
  assert.equal(view(50).cash, 150);
  assert.equal(view(75).cash, 250);
  assert.equal(view(1e6).cash, 400);
  assert.equal(view(1e6).population, 250);
  assert.deepEqual(w, fresh);
  act({ type: "collect", amount: 99999 }, 1.75);
  assert.equal(p.credits, 12503);
  assert.throws(() => act({ type: "collect" }, 1.9));
  assert.equal(view(2).cash, 3);
  act({ type: "collect" }, 1e6);
  assert.equal(p.credits, 12903);
  assert.equal(view(1e6).cash, 0);
});

test("upgrades require both cargo and credits, and never change past production", () => {
  const { p, w, act, view } = colony();
  for (const part of ["__proto__", "toString", "cash", ["farms"]])
    assert.throws(() => act({ type: "develop", part }));
  for (const part of ["farms", "factories", "citadel"]) act({ type: "develop", part }, 10);
  assert.equal(p.credits, 12500 - 450 - 800 - 1200);
  assert.deepEqual(p.cargo, [0, 0, 0, 0]);
  const built = view(10);
  assert.equal(built.cash, 30);
  assert.equal(built.population, 120);
  assert.equal(built.capacity, 500);
  assert.equal(built.treasury, 900);
  assert.equal(view(11).population, 124);
  assert.equal(view(11).cash, 35);
  const before = structuredClone([p, w]);
  assert.throws(() => act({ type: "develop", part: "citadel" }, 12));
  assert.deepEqual([p, w], before);
  p.cargo[1] = 12;
  p.credits = 899;
  assert.throws(() => act({ type: "develop", part: "farms" }, 12));
  assert.equal(p.cargo[1], 12);
  p.credits = 5000;
  act({ type: "develop", part: "farms" }, 12);
  act({ type: "develop", part: "farms" }, 12);
  assert.equal(p.credits, 5000 - 900 - 1350);
  assert.equal(buildCost("farms", 3), null);
  assert.throws(() => act({ type: "develop", part: "farms" }, 12));
  assert.equal(view(1e6).population, 1000);
});

test("visitors can aid a colony, but cannot collect, develop or farm unlimited rewards", () => {
  const { p, w, act, view } = colony();
  const other = pilot();
  const visit = (action) => planetAction(other, w, { ...action, owner: "Nova" }, start + cycle, "Comet");
  assert.throws(() => visit({ type: "collect" }));
  assert.throws(() => visit({ type: "develop", part: "farms" }));
  act({ type: "aid" }, 1);
  assert.equal(p.credits, 12500);
  visit({ type: "aid" });
  assert.equal(other.credits, 12800);
  assert.equal(other.cargo[1], 1);
  assert.equal(view(1).population, 222);
  assert.throws(() => visit({ type: "aid" }));
  other.cargo[1] = 6;
  visit({ type: "aid" });
  assert.equal(view(1).population, 250);
  assert.throws(() => visit({ type: "aid" }));
  assert.equal(other.credits, 13100);
  assert.equal(other.cargo[1], 3);
});

test("colonists board only at core ports and use berths independently of cargo", () => {
  const { p, w, act } = colony();
  const before = structuredClone(p);
  for (p.sector of [6, 8, 1024]) {
    assert.throws(() => act({ type: "board", qty: 1, sector: 1 }));
  }
  for (p.sector of [1, 2, 3, 4, 5, 7]) act({ type: "board", qty: 1 });
  for (const qty of [0, -1, 1.5, null, "1", undefined, 15]) {
    assert.throws(() => act({ type: "board", qty, berths: 200 }));
  }
  assert.equal(p.passengers, 6);
  act({ type: "board", qty: 14 });
  assert.throws(() => act({ type: "board", qty: 1 }));
  planetAction(p, w, { type: "board", qty: 10 }, start, "Nova", 30);
  assert.equal(p.passengers, 30);
  assert.deepEqual(p.cargo, before.cargo);
  assert.equal(p.credits, before.credits);
});

test("pilots can split a ferry run across their own and other players' planets", () => {
  const { p, w, act, view } = colony();
  p.sector = 1;
  act({ type: "board", qty: 20 });
  p.sector = 8;
  for (const qty of [0, -1, 1.5, "1", 21]) {
    assert.throws(() => act({ type: "land", qty, passengers: 99 }));
  }
  act({ type: "land", qty: 7, fare: 999 });
  assert.equal(view(0).population, 107);
  assert.equal(p.passengers, 13);
  assert.equal(p.credits, 12528);
  p.sector = 9;
  assert.throws(() => act({ type: "land", qty: 13, sector: 8 }));
  const other = { ...pilot(), sector: 9, mapped: [9] };
  planetAction(other, w, { type: "found", name: "Juno" }, start, "Comet");
  act({ type: "land", qty: 13 });
  assert.equal(planetView(other, w, start)[9].population, 113);
  assert.equal(p.passengers, 0);
  assert.equal(p.credits, 12580);
  assert.equal(other.credits, 12500);
  assert.throws(() => act({ type: "land", qty: 1 }));
});

test("landing checks remaining space after growth and preserves passengers on rejection", () => {
  const { p, w, act, view } = colony();
  p.passengers = 20;
  const before = structuredClone([p, w]);
  assert.throws(() => act({ type: "land", qty: 11 }, 70));
  assert.deepEqual([p, w], before);
  act({ type: "land", qty: 10 }, 70);
  assert.equal(view(70).population, 250);
  assert.throws(() => act({ type: "land", qty: 1 }, 70));
  assert.equal(p.passengers, 10);
  assert.equal(p.credits, 12540);
});

test("citadel reserves use ship fuel, keep a jump in reserve and respect per-level capacity", () => {
  const { p, w, act, view } = colony();
  const store = { type: "storeFuel", target: 8 };
  const take = { type: "takeFuel", target: 8 };
  assert.throws(() => act(store), /citadel/);
  act({ type: "develop", part: "citadel" });
  assert.throws(() => act(take), /empty/);
  assert.equal(view(0).fuelCapacity, 100);
  for (let i = 0; i < 4; i++) act(store);
  assert.deepEqual([p.fuel, view(0).fuel], [10, 90]);
  assert.throws(() => act(store), /reserve/);
  p.fuel = 100;
  act(store);
  assert.deepEqual([p.fuel, view(0).fuel], [90, 100]);
  assert.throws(() => act(store), /reserve/);
  act(take);
  assert.deepEqual([p.fuel, view(0).fuel], [100, 90]);
  assert.throws(() => act(take), /full/);
  p.cargo = [0, 0, 4, 2];
  act({ type: "develop", part: "citadel" });
  act({ type: "develop", part: "citadel" });
  assert.equal(view(0).fuelCapacity, 300);
  assert.equal(view(1e6).fuel, 90);
  assert.equal(w.planets[8].fuel, 90);
});

test("only current friends can refuel and repair at another pilot's citadel", () => {
  const { p, w, act, view } = colony();
  act({ type: "develop", part: "citadel" });
  act({ type: "storeFuel" });
  const other = { ...pilot(), hull: 60, fuel: 5, credits: 159 };
  const visit = (type) => planetAction(other, w, { type, planet: 8, owner: "Nova" }, start, "Jet");
  const before = structuredClone([w, p, other]);
  for (const type of ["storeFuel", "takeFuel", "fixHull"]) assert.throws(() => visit(type), /allies/);
  assert.deepEqual([w, p, other], before);
  w.social = {
    corps: [
      { id: 1, members: ["Nova"], allies: [2] },
      { id: 2, members: ["Jet"], allies: [1] },
    ],
  };
  visit("takeFuel");
  assert.deepEqual([other.fuel, view(0).fuel], [30, 0]);
  visit("storeFuel");
  assert.deepEqual([other.fuel, view(0).fuel], [10, 20]);
  assert.throws(() => visit("fixHull"), /credits/);
  assert.equal(other.hull, 60);
  other.credits++;
  visit("fixHull");
  assert.deepEqual([other.hull, other.credits], [100, 0]);
  assert.throws(() => visit("fixHull"), /intact/);
  w.social.corps[1].allies = [];
  assert.throws(() => visit("takeFuel"), /allies/);
  assert.equal(view(0).fuel, 20);
});
