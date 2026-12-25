import test from "node:test";
import assert from "node:assert/strict";
import { rollClass, worldClasses } from "./worlds.js";
import { output, planetAction, planetView, settle } from "./colonies.js";

const cycle = 20 * 60_000;
const eden = {
  name: "Eden",
  owner: "Nova",
  at: 0,
  population: 200,
  cash: 0,
  farms: 1,
  factories: 1,
  citadel: 1,
};
const pilot = { sector: 8, mapped: [8] };

test("the galaxy assigns all five planet classes and ignores the pilot's requested outcome", () => {
  const sectors = Array.from({ length: 1017 }, (_, i) => i + 8);
  const outcomes = (salt) => sectors.map((sector) => rollClass(sector, salt));
  const first = outcomes(11456);
  assert.deepEqual(new Set(first), new Set(Object.keys(worldClasses)));
  assert.deepEqual(first, outcomes(11456));
  assert.notDeepEqual(first, outcomes(11457));
  const sector = sectors[first.indexOf("forge")];
  const p = { sector, torpedoes: 1, colonies: [] },
    w = { genesisSeed: 11456 };
  planetAction(p, w, { type: "found", name: "Eden", worldClass: "garden" }, 0, "Nova");
  assert.equal(w.planets[sector].worldClass, "forge");
  assert.equal(JSON.parse(JSON.stringify(w)).planets[sector].worldClass, "forge");
});

test("old saves stay temperate, specialized planets change food, growth, storage or factory output", () => {
  const at = (worldClass) => planetView(pilot, { planets: { 8: { ...eden, worldClass } } }, 24 * cycle)[8];
  const legacy = at(undefined);
  assert.deepEqual(legacy, at("temperate"));
  assert.equal(legacy.population, 296);
  assert.equal(legacy.treasury, 900);
  assert.equal(legacy.income, 8);
  assert.equal(legacy.provisions, 2);
  assert.equal(at("garden").provisions, 4);
  assert.equal(at("forge").provisions, 1);
  assert.equal(at("forge").income, 10);
  assert.equal(at("ocean").population, 320);
  assert.equal(at("glacial").treasury, 1150);
  const raw = { ...eden, factories: 0 };
  assert.deepEqual(output({ ...raw, worldClass: "forge" }), output(raw));
});

test("three weeks offline matches individual cycles through bombardment, assembly and full stores", () => {
  for (const [worldClass, type] of Object.entries(worldClasses)) {
    const initial = {
      ...eden,
      worldClass,
      disruption: 108,
      assembling: true,
      work: 20,
      farms: 3,
      factories: 3,
    };
    const cycles = 21 * 72;
    const batch = settle(initial, cycles * cycle + 90);
    let step = initial;
    for (let t = 1; t <= cycles; t++) step = settle(step, t * cycle);
    assert.deepEqual(batch, step);
    assert.equal(batch.population, 1000);
    assert.equal(batch.provisions, type.store);
    assert.equal(batch.cash, worldClass === "glacial" ? 1150 : 900);
    assert.equal(batch.defense.fighters, 25);
    assert.equal(batch.disruption, 0);
    assert.equal(batch.at, cycles * cycle);
  }
});

test("bombs halve farm output and capacity limits prevent banking weeks of extra harvests", () => {
  const start = { ...eden, worldClass: "garden", disruption: 12 };
  const recovered = settle(start, 12 * cycle);
  assert.equal(recovered.provisions, 1);
  assert.equal(settle(recovered, 24 * cycle).provisions, 3);
  const full = settle(recovered, 72 * 21 * cycle);
  assert.equal(full.provisions, 24);
  const empty = { ...full, provisions: 0 };
  assert.equal(settle(empty, empty.at + 5 * cycle).provisions, 0);
  assert.equal(settle(empty, empty.at + 6 * cycle).provisions, 1);
});

test("only a founder in orbit may load provisions and the transfer fits the remaining hold", () => {
  const p = { ...pilot, cargo: [1, 2, 0, 1] },
    w = { planets: { 8: { ...eden, provisions: 5 } } };
  const take = (name, target = 8) => planetAction(p, w, { type: "harvest", target }, 0, name, 20, 6);
  assert.throws(() => take("Other"), /founder/);
  assert.throws(() => take("Nova", 9), /orbit/);
  assert.equal(w.planets[8].provisions, 5);
  take("Nova");
  assert.deepEqual(p.cargo, [1, 4, 0, 1]);
  assert.equal(w.planets[8].provisions, 3);
  assert.throws(() => take("Nova"), /hold/);
  assert.equal(w.planets[8].provisions, 3);
});
