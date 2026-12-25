import assert from "node:assert/strict";
import test from "node:test";
import { withdrawal } from "./treasury.js";
import { planetAction } from "./colonies.js";

test("the treasury allowance spans colonies, rolls over at midnight UTC and never taxes production", () => {
  const day = 86400000;
  const p = { sector: 8, credits: 0 };
  const world = { planets: {} };
  function collect(id, cash, now) {
    const planet = (world.planets[id] = {
      at: now,
      name: "Home",
      owner: "Nova",
      cash,
      population: 200,
      farms: 0,
      factories: 2,
      citadel: 3,
      defense: { fighters: 8 },
    });
    const { net } = withdrawal(p, cash, now),
      old = p.credits;
    planetAction(p, world, { type: "collect", planet: id }, now, "Nova");
    assert.equal(p.credits - old, net);
    assert.equal(world.planets[id].defense.fighters, planet.defense.fighters);
    assert.equal(world.planets[id].cash, 0);
  }
  collect(8, 5000, day - 5000);
  collect(1032, 3000, day - 2000);
  assert.equal(p.credits, 6700);
  collect(8, 2000, day - 1);
  assert.equal(p.credits, 7400);
  collect(1032, 3000, day);
  assert.equal(p.credits, 10400);
});
test("repeated withdrawals get the same net payout as a single collection", () => {
  const p = {};
  let collected = 0;
  for (let i = 0; i < 189; i++) {
    const { net, ledger } = withdrawal(p, 131, 1);
    collected += net;
    p.collections = ledger;
  }
  assert.equal(collected, withdrawal({}, 189 * 131, 1).net);
});
