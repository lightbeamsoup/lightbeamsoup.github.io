import test from "node:test";
import assert from "node:assert/strict";
import { career } from "./careers.js";
import { settle } from "./colonies.js";
import { conquestQuote, conquestReason, resolveConquest } from "./conquest.js";
import { gateExit } from "./gates.js";
import { apply, newPlayer, newWorld, view } from "./game.js";
import { confirmRaid, defensePanel, defenseReports } from "./defense-panel.js";
import { factoryPanel } from "./industry-panel.js";

const start = Date.UTC(2026, 4, 11);
const day = 86_400_000;
const key = 1032;
function system() {
  const p = { sector: 8, hull: 100, fighters: 150, colonies: [8], credits: 1000 };
  const colony = {
    name: "Drift",
    owner: "Mira",
    at: start,
    worldClass: "ocean",
    population: 1000,
    cash: 5200,
    farms: 3,
    factories: 3,
    citadel: 3,
    defense: { fighters: 20, mines: 3 },
    gate: 1024,
  };
  const w = {
    planets: {
      8: { ...colony, name: "Sunrise", owner: "Sol", gate: undefined },
      [key]: colony,
      1024: { ...colony, name: "Terminus", gate: key },
    },
  };
  const action = (type, at) => ({
    type,
    planet: key,
    target: 8,
    quote: conquestQuote(settle(w.planets[key], at)),
  });
  const act = (type, at, remaining = 12) => resolveConquest(p, w, "Sol", action(type, at), at, remaining);
  function reject(type, at, args = {}, pilot = "Sol", remaining = 12) {
    const before = structuredClone([p, w]);
    assert.throws(() => resolveConquest(p, w, pilot, { ...action(type, at), ...args }, at, remaining));
    assert.deepEqual([p, w], before);
  }
  return { p, w, action, act, reject };
}

test("a breach destroys defenders, costs ship fighters and hull, and warns the owner without transferring", () => {
  const { p, w, act, action } = system();
  const original = structuredClone(w.planets[key]);
  const q = action("breach", start).quote;
  assert.deepEqual(q, {
    owner: "Mira",
    fighters: 20,
    mines: 3,
    citadel: 3,
    loss: 105,
    damage: 56,
    gate: true,
    siegeAt: null,
  });
  assert.equal(conquestReason(p, original, "Sol", "breach", start, 12), "");
  assert.match(act("breach", start), /Breached Drift/);
  assert.deepEqual(w.planets[key], {
    ...original,
    defense: { fighters: 0, mines: 0, protectedUntil: 0 },
    siege: { at: start, attacker: "Sol", opens: start + day, expires: start + 2 * day },
  });
  assert.deepEqual(p, { sector: 8, hull: 44, fighters: 45, colonies: [8], credits: 1000 });
  assert.equal(career(w, "Sol").bounty, 2500);
  assert.deepEqual(w.reports, {
    "@Mira": [
      { event: "breach", attacker: "Sol", at: start, sector: 8, planet: key, damage: 56, name: "Drift" },
    ],
  });
});

test("only the original attacker can claim in the second day, preserving structures, gate and founding pilot", () => {
  const { p, w, act, reject } = system();
  const transit = { type: "transit", target: 8, planet: key, other: 1024, to: 1024 };
  const orbit = structuredClone(w.planets[8]);
  act("breach", start);
  assert.throws(() => gateExit(p, w, "Sol", transit));
  reject("conquer", start + day - 1);
  reject("conquer", start + day, {}, "Rogue");
  reject("conquer", start + day, {}, "Sol", 7);
  p.colonies.push(key); // Stale holdings from a previous occupation.
  assert.match(act("conquer", start + day, 8), /Conquered Drift/);
  const c = w.planets[key];
  assert.deepEqual([c.founder, c.owner, c.siege], ["Mira", "Sol", undefined]);
  assert.deepEqual([c.citadel, c.farms, c.factories, c.population, c.cash], [3, 3, 3, 1000, 5200]);
  assert.deepEqual(c.defense, { fighters: 20, mines: 0, protectedUntil: start + 3 * day });
  assert.deepEqual(p, { sector: 8, hull: 44, fighters: 25, colonies: [8, key], credits: 1000 });
  assert.deepEqual(w.planets[8], orbit);
  assert.equal(gateExit(p, w, "Sol", transit), 1024);
  assert.throws(() => gateExit(p, w, "Mira", transit));
  assert.equal(career(w, "Sol").bounty, 7500);
  assert.deepEqual(w.reports["@Mira"][0], {
    event: "conquer",
    attacker: "Sol",
    at: start + day,
    sector: 8,
    planet: key,
    damage: 0,
    name: "Drift",
  });
  p.fighters = 150;
  p.hull = 100;
  reject("breach", start + 3 * day - 1, {}, "Mira");
});

test("siege window excludes its expiry, and another conqueror cannot overwrite the original founder", () => {
  const { w, act, reject } = system();
  w.planets[key].founder = "Ivy";
  act("breach", start);
  reject("conquer", start + 2 * day);
  reject("breach", start + 2 * day - 1);
  act("conquer", start + 2 * day - 1);
  assert.equal(w.planets[key].founder, "Ivy");
});

test("malformed, stale, remote, underfunded, friendly or shielded attacks never mutate pilot or world", () => {
  const { p, w, action, act, reject } = system();
  reject("conquer", start);
  reject("raidPlanet", start);
  reject("breach", start, {}, "Sol", 11);
  for (const args of [
    { target: 9 },
    { planet: 1024 },
    { planet: undefined },
    { planet: "1032" },
    { quote: undefined },
  ])
    reject("breach", start, args);
  const quote = action("breach", start).quote;
  for (const field of Object.keys(quote))
    reject("breach", start, { quote: { ...quote, [field]: undefined } });
  w.planets[key].defense.protectedUntil = start + 1;
  reject("breach", start);
  w.planets[key].defense.protectedUntil = start;
  reject("breach", start, {}, "Mira");
  p.hull = quote.damage;
  reject("breach", start);
  p.hull++;
  p.fighters = quote.loss - 1;
  reject("breach", start);
  p.fighters++;
  w.social = { corps: [{ id: 1, members: ["Mira", "Sol"], allies: [] }] };
  reject("breach", start);
  delete w.social;
  act("breach", start);
  assert.equal(p.hull, 1);
  assert.equal(p.fighters, 0);
  p.fighters = 19;
  reject("conquer", start + day);
  p.fighters++;
  const c = w.planets[key];
  c.defense.fighters++;
  reject("conquer", start + day);
  c.defense.fighters--;
  c.defense.mines++;
  reject("conquer", start + day);
  c.defense.mines--;
  c.defense.protectedUntil = start + 2 * day;
  reject("conquer", start + day);
  c.defense.protectedUntil = 0;
  const stale = action("conquer", start + day).quote;
  c.siege.at++;
  reject("conquer", start + day, { quote: stale });
  w.social = {
    corps: [
      { id: 1, members: ["Mira"], allies: [2] },
      { id: 2, members: ["Sol"], allies: [1] },
    ],
  };
  reject("conquer", start + day);
  delete w.social;
  act("conquer", start + day);
  assert.equal(p.fighters, 0);
});

test("siege pauses fighter assembly without retroactive catch-up, and a manual deployment ends it", () => {
  const { p, w, action } = system();
  const world = { ...newWorld(), ...w };
  Object.assign(world.planets[key], { assembling: true, work: 24 });
  const ship = { ...newPlayer(), ...p, ship: 4, mapped: [8] };
  apply(ship, world, action("breach", start), start, "Sol");
  const c = world.planets[key];
  const during = settle(c, start + 2 * day - 1);
  assert.equal(during.defense.fighters, 0);
  assert.equal(during.work, 24);
  assert.ok(during.provisions > 0);
  assert.match(factoryPanel(during, true), /Assembly pauses/);
  assert.doesNotMatch(factoryPanel(during, true), /pauseLine|startLine/);
  const expired = settle(c, start + 2 * day);
  assert.equal(expired.siege, undefined);
  assert.equal(expired.defense.fighters, 1);
  assert.deepEqual(expired, settle(during, start + 2 * day));
  for (const type of ["bombard", "raidPlanet"]) {
    assert.throws(() => apply(ship, world, { type, target: 8, planet: key }, start + day, "Sol"), /siege/);
  }
  const rescue = { ...newPlayer(), sector: 8, mapped: [8], colonies: [key, 1024] };
  const takeover = action("conquer", start + day);
  apply(
    rescue,
    world,
    { type: "deploy", planet: key, target: 8, unit: "mines", qty: 1 },
    start + day,
    "Mira",
  );
  assert.equal(world.planets[key].siege, undefined);
  assert.equal(world.planets[key].defense.mines, 1);
  assert.equal(world.planets[key].defense.protectedUntil, start + 2 * day);
  assert.match(world.reports["@Sol"][0].support, /ended your siege/);
  assert.throws(() => apply(ship, world, takeover, start + day, "Sol"), /protected/);
  assert.equal(world.planets[key].owner, "Mira");
});

test("the review screens, owner alerts and pilot holdings follow a conquest and the first transit", () => {
  const { p, w } = system();
  const world = { ...newWorld(), ...w };
  const attacker = { ...newPlayer(), ...p, ship: 4, mapped: [8] };
  const owner = { ...newPlayer(), mapped: [1, 8, 1024], colonies: [key, 1024] };
  const preview = (at) => ({ ...view(attacker, world, at, "Sol"), name: "Sol" });
  const before = preview(start);
  assert.equal(before.planets[key].gate, true);
  assert.equal(before.gates.length, 0);
  assert.match(defensePanel(before, key), /data-do="reviewBreach"[^>]*>/);
  const breach = { ...conquestQuote(before.planets[key]), operation: "breach" };
  const first = confirmRaid(before, key, breach);
  assert.match(first, /150 → 45/);
  assert.match(first, /100 → 44/);
  assert.match(first, /Start siege · 12 turns/);
  assert.match(first, /2,500 cr bounty/);
  apply(attacker, world, { type: "breach", planet: key, target: 8, quote: breach }, start, "Sol");
  assert.equal(attacker.spent, 12);
  const waiting = defensePanel(preview(start + 1), key);
  for (const cmd of ["reviewConquer", "review", "reviewBomb"]) {
    assert.match(waiting, new RegExp('data-do="' + cmd + '"[^>]*disabled'));
  }
  const ready = preview(start + day);
  const messages = defenseReports(view(owner, world, start + day, "Mira"));
  assert.match(messages, /Drift.*Sol breached/);
  assert.match(messages, /data-do="sector-8"/);
  assert.doesNotMatch(defensePanel(ready, key), /data-do="reviewConquer"[^>]*disabled/);
  const capture = { ...conquestQuote(ready.planets[key]), operation: "conquer" };
  const second = confirmRaid(ready, key, capture);
  assert.match(second, /45 → 25/);
  assert.match(second, /departure rights at its wormhole/);
  assert.match(second, /Conquer planet · 8 turns/);
  apply(attacker, world, { type: "conquer", planet: key, target: 8, quote: capture }, start + day, "Sol");
  assert.equal(attacker.spent, 8);
  const former = view(owner, world, start + day, "Mira");
  assert.deepEqual(former.player.colonies, [1024]);
  assert.equal(former.coverage.sites[8], undefined);
  assert.match(defenseReports(former), /Drift.*Sol captured/);
  assert.deepEqual(preview(start + day).player.colonies, [8, key]);
  apply(
    attacker,
    world,
    { type: "transit", planet: key, target: 8, other: 1024, to: 1024 },
    start + day,
    "Sol",
  );
  assert.equal(attacker.spent, 11);
  assert.equal(attacker.sector, 1024);
});
