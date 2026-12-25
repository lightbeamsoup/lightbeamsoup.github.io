import test from "node:test";
import assert from "node:assert/strict";
import { planetKey, planetKeys, planetSector } from "./planets.js";
import { planetAction, planetView } from "./colonies.js";
import { rollClass } from "./worlds.js";

function system(sector = 8) {
  const p = {
    sector,
    mapped: [sector],
    torpedoes: 6,
    colonies: [],
    passengers: 8,
    credits: 5000,
    cargo: [4, 4, 2, 1],
    hull: 97,
    fuel: 100,
  };
  const w = { genesisSeed: 37 };
  const act = (action) => planetAction(p, w, action, 0, "Delphi");
  const found = (name) => act({ type: "found", name, planet: 300, owner: "Impostor" });
  return { p, w, act, found };
}

test("each frontier sector has five distinct slots, including the last sector", () => {
  for (const sector of [8, 1023, 1024]) {
    const { p, w, found } = system(sector);
    const ids = Array.from({ length: 5 }, (_, i) => sector + i * 1024);
    for (const key of ids) {
      found("World " + key);
      assert.equal(planetSector(key), sector);
      assert.equal(planetSector(String(key)), sector);
      assert.equal(w.planets[key].worldClass, rollClass(key, w.genesisSeed));
    }
    assert.deepEqual(planetKeys(w.planets, sector), ids);
    assert.deepEqual(p.colonies, ids);
    assert.deepEqual(Object.keys(planetView(p, w, 0)).map(Number), ids);
    assert.deepEqual(planetView({ mapped: [sector - 1] }, w, 0), {});
    const full = structuredClone([w, p]);
    assert.throws(() => found("Overflow"), /five/);
    assert.deepEqual([w, p], full);
    assert.equal(p.torpedoes, 1);
  }
});

test("a new colony fills the first free slot without renumbering older worlds", () => {
  const { p, w, found } = system();
  found("Original");
  const legacy = w.planets[8];
  delete legacy.worldClass;
  w.planets[2056] = { ...legacy, name: "Far moon", owner: "Sirius" };
  const prior = structuredClone(w.planets);
  found("Middle");
  assert.deepEqual(planetKeys(w.planets, 8), [8, 1032, 2056]);
  assert.deepEqual(p.colonies, [8, 1032]);
  assert.deepEqual(w.planets[8], prior[8]);
  assert.deepEqual(w.planets[2056], prior[2056]);
  assert.equal(planetView(p, w, 0)[8].worldClass, "temperate");
  assert.equal(planetKey(p, w, {}), 8);
});

test("settlement, production, services and treasury address only the selected planet", () => {
  const { p, w, act, found } = system();
  found("First");
  found("Second");
  w.planets[8].cash = 250;
  w.planets[1032].cash = 177;
  const first = structuredClone(w.planets[8]);
  const second = (type, args) => act({ type, target: 8, planet: 1032, ...args });
  second("land", { qty: 4 });
  second("develop", { part: "factories" });
  second("production", { enabled: true });
  second("develop", { part: "citadel" });
  second("storeFuel");
  second("fixHull");
  second("collect");
  const c = w.planets[1032];
  assert.deepEqual(
    [c.population, c.factories, c.assembling, c.citadel, c.fuel, c.cash],
    [104, 1, true, 1, 25, 0],
  );
  assert.deepEqual([p.fuel, p.hull, p.credits], [75, 100, 5000 + 16 - 800 - 1200 - 12 + 177]);
  assert.deepEqual(w.planets[8], first);
  act({ type: "collect" });
  assert.equal(w.planets[8].cash, 0);
});

test("malformed and out-of-sector keys cannot fall back to the local planet", () => {
  const { p, w, act, found } = system();
  found("First");
  found("Second");
  w.planets[9] = { ...w.planets[8] };
  w.planets[1033] = { ...w.planets[8] };
  const before = structuredClone([w, p]);
  for (const planet of [0, 9, 1033, 2056, 5128, -1, 8.1, "1032", [8], {}, "__proto__", null])
    assert.throws(() => act({ type: "land", qty: 1, planet }), /sector/);
  assert.throws(() => act({ type: "land", qty: 1, planet: 1032, target: 1032 }), /sector/);
  assert.deepEqual([w, p], before);
});
