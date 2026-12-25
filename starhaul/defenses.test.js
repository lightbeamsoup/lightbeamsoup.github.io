import test from "node:test";
import assert from "node:assert/strict";
import { apply, daily, dayOf, newPlayer, newWorld, ships, view } from "./game.js";
import { defensesAt, raidForecast, reportLimit } from "./defenses.js";

const start = Date.UTC(2030, 0, 1);
const hour = 3600000;
const raid = { type: "raidPlanet", target: 8 };
const fighter = { type: "deploy", unit: "fighters", qty: 1 };
const mine = { type: "deploy", unit: "mines", qty: 1 };
function pilot() {
  const p = newPlayer();
  p.mapped.push(8);
  p.sector = 8;
  return p;
}
function setup() {
  const w = newWorld(),
    owner = pilot(),
    visitor = pilot();
  const act = (a, now = start) => apply(owner, w, a, now, "Daylight");
  const attack = (a = raid, now = start) => apply(visitor, w, a, now, "Nightshift");
  act({ type: "found", name: "Crescent Bay" });
  w.planets[8].cash = 400;
  return { w, owner, visitor, act, attack };
}

test("legacy citadels defend immediately and expand equipment capacity at every level", () => {
  const { w, owner, act } = setup();
  assert.equal(w.planets[8].defense, undefined);
  w.planets[8].citadel = 1;
  assert.deepEqual(defensesAt(view(owner, w, start, "Daylight").planets[8]), { fixed: 8, total: 8 });
  assert.equal(view(newPlayer(), w, start, "Stranger").planets[8], undefined);
  owner.fighters = 35;
  owner.mines = 6;
  owner.cargo = [0, 0, 4, 2];
  for (let level = 1; level <= 3; level++) {
    if (level !== 1) act({ type: "develop", part: "citadel" });
    act({ ...fighter, qty: level === 1 ? 25 : 5 });
    act({ ...mine, qty: level === 1 ? 4 : 1 });
    assert.throws(() => act(fighter), /room/);
    assert.throws(() => act(mine), /room/);
  }
  const planet = w.planets[8];
  assert.deepEqual(defensesAt(planet), { fixed: 45, total: 57 });
  assert.ok(ships.every((ship) => raidForecast(planet, ship).blocked));
  assert.deepEqual(
    ships.filter((ship) => raidForecast(planet, ship).mineUsed).map((s) => s.name),
    ["Revenant"],
  );
});

test("deploy and recall transfer carried units without charging or refunding credits", () => {
  const { owner, w, act } = setup();
  assert.deepEqual([owner.fighters, owner.mines], [20, 2]);
  owner.credits = 0;
  const before = structuredClone({ owner, w });
  for (const unit of ["citadel", "__proto__", "constructor", ["mines"], null])
    assert.throws(() => act({ ...fighter, unit }), /unit/);
  for (const qty of [-1, 0, 1.25, Number.MAX_SAFE_INTEGER + 1, "1", Infinity, null])
    assert.throws(() => act({ ...mine, qty }), /quantity/);
  assert.throws(() => act({ ...mine, type: "recall" }), /enough/);
  assert.deepEqual({ owner, w }, before);
  act(fighter);
  act(mine);
  assert.deepEqual([owner.fighters, owner.mines, owner.credits], [19, 1, 0]);
  act({ ...fighter, type: "recall" });
  act({ ...mine, type: "recall" });
  assert.deepEqual([owner.fighters, owner.mines, owner.credits], [20, 2, 0]);
  owner.credits = 12000;
  assert.throws(() => act({ ...mine, qty: 3 }), /aboard/);
  owner.sector = 1;
  assert.throws(() => act(fighter), /sector/);
});

test("legacy ships start with no carried defenses and cannot recall beyond the active bay", () => {
  const { w, owner, act } = setup();
  w.planets[8].defense = { fighters: 2, mines: 2, protectedUntil: 0 };
  for (const command of [fighter, mine]) {
    const { unit } = command;
    delete owner[unit];
    assert.throws(() => act(command), /aboard/);
    act({ ...command, type: "recall" });
    assert.equal(owner[unit], 1);
    const cap = unit === "fighters" ? 60 : 12;
    owner[unit] = cap;
    const before = structuredClone({ owner, w });
    assert.throws(() => act({ ...command, type: "recall" }), /room/);
    assert.deepEqual({ owner, w }, before);
    act(command);
    act({ ...command, type: "recall" });
    assert.equal(owner[unit], cap);
  }
});

test("allies can donate from their own ship to one planet and only the founder can withdraw", () => {
  const { w, owner, visitor, act, attack } = setup();
  owner.torpedoes++;
  act({ type: "found", name: "New Moon" });
  const first = structuredClone(w.planets[8]);
  const gift = { ...fighter, qty: 20, planet: 1032 };
  assert.throws(() => attack({ ...gift, ally: true, owner: "Nightshift" }), /founder/);
  w.social = { corps: [{ members: ["Daylight", "Nightshift"], allies: [] }] };
  attack(gift);
  assert.deepEqual([owner.fighters, visitor.fighters, w.planets[1032].defense.fighters], [20, 0, 20]);
  const report = w.reports["@Daylight"][0];
  assert.deepEqual([report.sector, report.planet], [8, 1032]);
  assert.throws(() => attack(gift), /room/);
  assert.throws(() => attack({ ...gift, type: "recall" }), /founder/);
  act({ ...gift, type: "recall" });
  assert.equal(owner.fighters, 40);
  assert.equal(w.planets[1032].defense.fighters, 0);
  assert.deepEqual(w.planets[8], first);
});

test("colocated planets have independent defenses, raid shields and treasury reports", () => {
  const { w, owner, act, attack } = setup();
  owner.torpedoes++;
  act({ type: "found", name: "New Moon" });
  w.planets[1032].cash = 200;
  act({ ...mine, planet: 1032 });
  const first = structuredClone(w.planets[8]);
  const secondRaid = { ...raid, planet: 1032 };
  assert.throws(() => attack({ ...secondRaid, target: 1032 }), /sector/);
  attack(secondRaid);
  assert.deepEqual(w.planets[8], first);
  assert.equal(w.planets[1032].cash, 140);
  assert.equal(w.planets[1032].defense.mines, 0);
  assert.throws(() => attack(secondRaid), /protected/);
  attack(raid);
  assert.equal(w.planets[8].cash, 200);
  assert.deepEqual(
    w.reports["@Daylight"].map((r) => [r.sector, r.planet]),
    [
      [8, 8],
      [8, 1032],
    ],
  );
});

test("aid and ferry flights leave even a fully armed planet peaceful", () => {
  const { w, owner, visitor, act } = setup();
  owner.fighters = 20;
  owner.mines = 3;
  act({ ...fighter, qty: 20 });
  act({ ...mine, qty: 3 });
  visitor.cargo[1] = 3;
  visitor.passengers = 20;
  const defense = structuredClone(w.planets[8].defense);
  apply(visitor, w, { type: "land", qty: 20 }, start, "Visitor");
  apply(visitor, w, { type: "aid" }, start, "Visitor");
  assert.equal(visitor.hull, 100);
  assert.equal(w.planets[8].population, 180);
  assert.deepEqual(w.planets[8].defense, defense);
  assert.equal(w.reports, undefined);
});

test("stale quotes, incorrect targets and inadequate turns or hull leave no battle effects", () => {
  const { w, visitor, act, attack } = setup();
  const quote = raidForecast(w.planets[8], ships[0]);
  act(mine);
  const before = structuredClone({ w, visitor });
  assert.throws(() => attack({ ...raid, quote }), /conditions changed/);
  assert.throws(() => attack({ ...raid, target: 22 }), /sector/);
  assert.deepEqual({ w, visitor }, before);
  visitor.day = dayOf(start);
  visitor.spent = daily - 3;
  assert.throws(() => attack(), /turns/);
  visitor.spent = daily - 4;
  visitor.hull = 22;
  assert.throws(() => attack(), /Repair/);
  assert.deepEqual(w, before.w);
  assert.equal(visitor.spent, daily - 4);
  visitor.hull = 23;
  attack();
  assert.equal(visitor.hull, 1);
  assert.equal(visitor.spent, daily);
  assert.equal(w.planets[8].defense.mines, 0);
  assert.equal(w.planets[8].cash, 280);
  assert.equal(w.careers["@Nightshift"].bounty, 120);
  assert.equal(w.careers["@Nightshift"].infamy, 1);
});

test("21 days of alternating attackers consume mines only when permanent defenses fall short", () => {
  const { w, owner, visitor, act } = setup();
  owner.cargo = [0, 0, 6, 3];
  owner.fighters = 35;
  owner.mines = 6;
  for (let i = 0; i < 3; i++) act({ type: "develop", part: "citadel" });
  act({ ...fighter, qty: 35 });
  act({ ...mine, qty: 6 });
  const other = pilot();
  visitor.ship = 5;
  other.ship = 3;
  // Both pilots have a repair budget for all 42 raids, even if every one fails.
  visitor.credits = other.credits = 25_000;
  let used = 0,
    locked = 0;
  for (let i = 0; i < 168; i++) {
    const now = start + i * 3 * hour;
    const p = i % 4 < 2 ? visitor : other;
    const name = p === visitor ? "Nova" : "Sol";
    const fire = () => apply(p, w, raid, now, name);
    if (i % 2) {
      const previous = structuredClone({ w, p });
      assert.throws(fire, /protected/);
      assert.deepEqual({ w, p }, previous);
      locked++;
      continue;
    }
    const before = view(owner, w, now, "Daylight").planets[8];
    fire();
    const after = w.planets[8];
    assert.equal(after.cash, before.cash);
    assert.equal(after.defense.fighters, 35);
    assert.equal(after.defense.mines, before.defense.mines - Number(p === visitor));
    assert.equal(after.owner, "Daylight");
    assert.equal(after.citadel, 3);
    assert.equal(after.population, before.population);
    assert.equal(view(p, w, now, name).reports.length, 0);
    apply(p, w, { type: "repair" }, now, name);
    if (i % 8 === 6) {
      const qty = 6 - after.defense.mines;
      owner.sector = 4;
      act({ type: "stock", unit: "mines", qty }, now);
      owner.sector = 8;
      act({ ...mine, qty }, now);
      act({ type: "collect" }, now);
      used += qty;
    }
  }
  assert.equal(locked, 84);
  assert.equal(used, 42);
  const reports = view(owner, w, start + 21 * 24 * hour, "Daylight").reports;
  assert.equal(reports.length, reportLimit);
  assert.ok(reports.every((r) => r.blocked && !r.loot));
  assert.equal(w.careers, undefined);
});
