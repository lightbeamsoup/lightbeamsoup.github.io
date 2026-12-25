import assert from "node:assert/strict";
import test from "node:test";
import { apply, daily, dayOf, newPlayer, newWorld, ships, view } from "./game.js";
import { settle } from "./colonies.js";
import { bombForecast } from "./defenses.js";

const now = Date.UTC(2031, 0, 1);
const tick = 20 * 60000;
const line = { type: "production", target: 8, enabled: true };
function facility() {
  const owner = newPlayer(),
    attacker = newPlayer(),
    w = newWorld();
  owner.sector = attacker.sector = 8;
  attacker.bombs = 1;
  owner.mapped.push(8);
  attacker.mapped.push(8);
  const manage = (action, n = 0) => apply(owner, w, action, now + n * tick, "Ash");
  const attack = (a, n = 0) => apply(attacker, w, a, now + n * tick, "Pine");
  const planet = (n = 0) => view(owner, w, now + n * tick, "Ash").planets[8];
  const preview = () => ({ type: "bombard", target: 8, quote: bombForecast(planet(), ships[attacker.ship]) });
  manage({ type: "found", name: "Range" });
  Object.assign(w.planets[8], { population: 1000, farms: 3, factories: 3, citadel: 3 });
  return { owner, attacker, w, manage, attack, preview, planet };
}

test("only the local founder can schedule fighters at an industrial colony", () => {
  const { w, manage, attack } = facility();
  const initial = structuredClone(w);
  assert.throws(() => attack(line), /own/);
  assert.throws(() => manage({ ...line, target: 12 }), /own/);
  assert.throws(() => manage({ ...line, enabled: "yes" }), /order/);
  assert.deepEqual(w, initial);
  w.planets[8].factories = 0;
  assert.throws(() => manage(line), /factory/);
});

test("fighter assembly charges exactly 200 output, resumes and pauses automatically at capacity", () => {
  const { w, manage, planet, owner } = facility();
  manage(line);
  const initial = structuredClone(w);
  assert.equal(planet(11).work, 198);
  assert.equal(planet(11).defense.fighters, 0);
  assert.equal(planet(12).cash, 12 * 72 - 200);
  assert.equal(planet(12).defense.fighters, 1);
  assert.equal(planet(12).work, 0);
  assert.deepEqual(w, initial);
  manage({ ...line, enabled: false }, 11);
  assert.equal(planet(20).work, 198);
  assert.equal(planet(20).income, 72);
  manage(line, 20);
  assert.equal(planet(21).defense.fighters, 1);
  assert.equal(planet(1e6).defense.fighters, 7);
  assert.equal(planet(1e6).income, 72);
  assert.equal(planet(1e6).cash, 1900);
  const { fighters, credits } = owner;
  manage({ type: "recall", unit: "fighters", qty: 1 }, 100);
  assert.deepEqual([owner.fighters, owner.credits], [fighters + 1, credits]);
  assert.equal(planet(100).defense.fighters, 6);
  assert.equal(planet(112).defense.fighters, 7);
});

test("one offline catch-up matches individual cycles across growth, disruption and assembly", () => {
  const { w } = facility();
  for (const factories of [1, 2, 3])
    for (const population of [121, 253, 567, 915, 1000]) {
      const original = {
        ...w.planets[8],
        population,
        factories,
        assembling: true,
        disruption: 31,
        work: 147,
        defense: { fighters: 2, mines: 1, protectedUntil: now + tick },
      };
      const before = structuredClone(original);
      let sequential = original;
      for (let i = 1; i <= 300; i++) {
        sequential = settle(sequential, now + i * tick);
        if ([10, 31, 32, 118, 300].includes(i))
          assert.deepEqual(settle(original, now + i * tick + 127), sequential);
      }
      assert.deepEqual(original, before);
    }
});

test("a strike consumes one carried bomb, displaces settlers, halves production temporarily and pays no loot", () => {
  const { w, owner, attacker, attack, planet, preview, manage } = facility();
  Object.assign(w.planets[8], { citadel: 0, cash: 187 });
  attacker.credits = 0;
  const ship = structuredClone(attacker);
  attack(preview());
  assert.equal(attacker.credits, ship.credits);
  assert.equal(attacker.bombs, 0);
  assert.equal(attacker.hull, ship.hull - 10);
  assert.equal(attacker.spent, 8);
  assert.equal(w.careers["@Pine"].bounty, 1500);
  assert.equal(w.careers["@Pine"].infamy, 1);
  const c = planet();
  assert.deepEqual(
    [c.population, c.disruption, c.cash, c.factories, c.income, c.owner],
    [800, 108, 187, 3, 29, "Ash"],
  );
  assert.equal(planet(25).population, 1000);
  assert.equal(planet(107).income, 36);
  assert.equal(planet(108).income, 72);
  assert.equal(view(attacker, w, now, "Pine").reports.length, 0);
  assert.equal(view(owner, w, now, "Ash").reports[0].displaced, 200);
  owner.passengers = 20;
  manage({ type: "land", qty: 20 });
  assert.equal(planet().population, 820);
  assert.equal(planet().disruption, 108);
  assert.throws(() => attack({ type: "raidPlanet", target: 8 }), /protected/);
});

test("eligibility, stale previews, ownership, inventory, hull and daily turns are enforced before damage", () => {
  const { w, owner, attacker, attack, manage, preview } = facility();
  const saved = preview();
  assert.throws(() => manage(saved), /another/);
  assert.throws(() => attack({ ...saved, target: 9 }), /sector/);
  assert.throws(() => attack({ ...saved, quote: null }), /changed/);
  assert.throws(() => attack({ ...saved, quote: { ...saved.quote, cost: 6000 } }), /changed/);
  assert.throws(() => attack({ ...saved, quote: { ...saved.quote, bombs: 0 } }), /changed/);
  w.planets[8].factories = 0;
  assert.throws(() => attack(saved), /factory/);
  Object.assign(w.planets[8], { population: 249, factories: 3 });
  assert.throws(() => attack(saved), /250/);
  w.planets[8].population = 1000;
  manage({ type: "deploy", unit: "mines", qty: 1 });
  const before = structuredClone({ owner, w });
  assert.throws(() => attack(saved), /changed/);
  delete attacker.bombs;
  assert.throws(() => attack(preview()), /bomb/);
  attacker.bombs = 0;
  assert.throws(() => attack(preview()), /bomb/);
  attacker.bombs = 1;
  attacker.day = dayOf(now);
  attacker.spent = daily - 7;
  assert.throws(() => attack(preview()), /turns/);
  attacker.spent = daily - 8;
  attacker.hull = 46;
  assert.throws(() => attack(preview()), /Repair/);
  assert.deepEqual({ owner, w }, before);
  assert.equal(attacker.bombs, 1);
});

test("a fully fortified planet intercepts a flagship bomb and holds its production", () => {
  const { w, owner, attacker, attack, manage, preview, planet } = facility();
  owner.fighters = 7;
  attacker.ship = 5;
  const credits = attacker.credits;
  manage({ type: "deploy", unit: "fighters", qty: 7 });
  manage({ type: "deploy", unit: "mines", qty: 2 });
  const a = preview();
  assert.ok(a.quote.blocked);
  attack(a);
  const c = planet();
  assert.equal(c.population, 1000);
  assert.equal(c.income, 72);
  assert.equal(c.disruption, 0);
  assert.equal(c.defense.mines, 1);
  assert.equal(c.defense.fighters, 7);
  assert.equal(attacker.credits, credits);
  assert.equal(attacker.bombs, 0);
  assert.ok(w.reports["@Ash"][0].blocked);
});

test("bomb damage, shield and report target the second colony independently", () => {
  const { w, owner, attacker, attack, manage } = facility();
  owner.torpedoes++;
  manage({ type: "found", name: "Far Range" });
  const first = structuredClone(w.planets[8]);
  const second = w.planets[1032];
  Object.assign(second, { factories: 1, population: 250 });
  const quote = bombForecast(second, ships[attacker.ship]);
  attack({ type: "bombard", target: 8, planet: 1032, quote });
  assert.equal(w.planets[1032].population, 200);
  assert.ok(w.planets[1032].bombShield > now);
  assert.deepEqual(w.planets[8], first);
  const report = w.reports["@Ash"][0];
  assert.deepEqual([report.sector, report.planet, report.bombs], [8, 1032, 1]);
});
