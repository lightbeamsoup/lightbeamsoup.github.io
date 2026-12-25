import assert from "node:assert/strict";
import test from "node:test";
import { escortPreview, fighterCap, fighterRating, fitBay, orderWing, resolveEscort } from "./escorts.js";
import { hunt, raid } from "./careers.js";
import { outfit, raidColony } from "./defenses.js";
import { shipLoss } from "./recovery-yard.js";
import { newPlayer, ships, armor } from "./game.js";

const now = Date.UTC(2030, 0, 1);
const caps = [60, 80, 70, 120, 180, 150];

test("each ship launches just enough fighters to stop a complete enemy wing", () => {
  for (const [ship, fighters] of caps.entries()) {
    assert.equal(fighterCap(ship), fighters);
    const p = { ship, fighters, escort: true };
    assert.equal(fighterRating(p), [100, 115, 100, 130, 150, 140][ship]);
    const outcome = escortPreview(p, 54, armor(p));
    assert.equal(outcome.enemy, 18);
    assert.equal(outcome.intercepted, 18);
    assert.equal(outcome.launched, [18, 16, 18, 14, 12, 13][ship]);
    assert.equal(outcome.damage, 0);
    assert.equal(outcome.lost, [5, 4, 5, 4, 3, 4][ship]);
    assert.deepEqual(p, { ship, fighters, escort: true });
    resolveEscort(p, outcome);
    assert.equal(p.fighters, fighters - outcome.lost);
  }
});

test("stowed, legacy and empty bays do not intercept incoming fire", () => {
  for (const p of [
    {},
    { fighters: 2 },
    { escort: "true", fighters: 2 },
    { escort: false, fighters: 12 },
    { escort: true, fighters: 0, reserveFighters: 20 },
  ]) {
    const before = structuredClone(p);
    const preview = escortPreview(p, 18);
    assert.equal(preview.damage, 18);
    assert.equal(preview.lost, 0);
    assert.equal(preview.intercepted, 0);
    assert.equal(resolveEscort(p, preview), "");
    assert.deepEqual(p, before);
  }
});

test("fighter limits apply to each exchange, consume no reserves and can be reset to auto", () => {
  const p = { ship: 0, escort: true, fighters: 6, reserveFighters: 20 };
  orderWing(p, true, 3);
  const first = escortPreview(p, 24);
  assert.equal(first.launched, 3);
  assert.equal(first.damage, 15);
  assert.equal(first.lost, 1);
  assert.match(resolveEscort(p, first), /Lost 1 fighter/);
  assert.equal(p.fighters, 5);
  orderWing(p, true, 0);
  const next = escortPreview(p, 24);
  assert.equal(next.launched, 5);
  assert.equal(next.damage, 9);
  assert.equal(next.lost, 2);
  resolveEscort(p, next);
  assert.equal(p.fighters, 3);
  assert.equal(p.reserveFighters, 20);
  orderWing(p, false);
  assert.equal(escortPreview(p, 24).damage, 24);
});

test("armor applies to surviving enemy fighters, plating also improves interceptions", () => {
  const p = { ship: 0, escort: true, fighters: 10 };
  const before = escortPreview(p, 36, armor(p));
  assert.equal(before.damage, 6);
  p.plating = 2;
  const after = escortPreview(p, 36, armor(p));
  assert.equal(after.intercepted, 11);
  assert.equal(after.damage, 1);
  assert.equal(after.through, 1);
  assert.equal(after.rating, 110);
  assert.equal(after.blocked, 31);
});

test("every possible wing on every hull conserves fighters, and committing more never increases hull damage", () => {
  for (const [ship, fighters] of caps.entries()) {
    for (let plating = 0; plating <= 3; plating++) {
      for (let n = 6; n <= 18; n++) {
        let previous = Infinity;
        for (let wing = 0; wing <= fighters; wing++) {
          const p = { ship, fighters, plating, wing, escort: wing > 0 };
          const q = escortPreview(p, n * 3, armor(p));
          assert.ok(q.damage >= 0 && q.damage <= previous);
          assert.equal(q.damage + q.blocked, q.incoming);
          assert.equal(q.through + q.intercepted, n);
          assert.equal(q.through === 0, q.damage === 0);
          assert.ok(q.lost >= 0 && q.lost <= q.launched && q.launched <= wing);
          assert.equal(q.through === 0, wing >= q.needed);
          previous = q.damage;
        }
      }
    }
  }
});

test("switching hulls and returning to Haven conserve fighters and reserves", () => {
  for (const legacy of [{}, { fighters: 11 }]) {
    const before = structuredClone(legacy);
    fitBay(legacy, 1);
    assert.deepEqual(legacy, before);
  }
  const p = { ...newPlayer(), ship: 4, hangar: [0, 4], fighters: 175 };
  shipLoss(p, ships);
  assert.deepEqual([p.ship, p.fighters, p.reserveFighters], [0, 60, 115]);
  for (const index of [3, 1, 5, 2, 0, 0, 4]) {
    fitBay(p, index);
    assert.equal(p.fighters, Math.min(175, caps[index]));
    assert.equal(p.fighters + p.reserveFighters, 175);
  }
});

test("convoy and bounty fights use the reduced damage and spend escorts only on success", () => {
  const w = {};
  const pirate = { sector: 8, hull: 9, credits: 0, ship: 0, escort: true, fighters: 3 };
  const before = structuredClone(pirate);
  assert.throws(() => raid(pirate, w, now, "Jet"), /Repair/);
  assert.deepEqual(pirate, before);
  pirate.hull = 10;
  assert.match(raid(pirate, w, now, "Jet"), /−9 hull.*Lost 1 fighter/);
  assert.deepEqual([pirate.hull, pirate.credits, pirate.fighters], [1, 1400, 2]);
  const parked = structuredClone(pirate);
  const hunter = { sector: 8, hull: 2, credits: 0, ship: 4, escort: true, fighters: 9 };
  const ready = structuredClone(hunter);
  assert.throws(() => hunt(hunter, w, now, "Nova", "Nobody"), /bounty/);
  assert.deepEqual(hunter, ready);
  assert.match(hunt(hunter, w, now, "Nova", "Jet"), /no hull damage.*Lost 2 fighters/);
  assert.deepEqual([hunter.hull, hunter.credits, hunter.fighters], [2, 750, 7]);
  assert.deepEqual(pirate, parked);
});

test("planetary recall uses the active fighter bay while mines stay capped at 12", () => {
  const recall = { type: "recall", unit: "fighters", qty: 1 };
  for (const [ship, cap] of caps.entries()) {
    const p = { ship, fighters: cap - 1, mines: 12 };
    const planet = { owner: "Nova", name: "Eden", citadel: 0, defense: { fighters: 2, mines: 1 } };
    outfit(p, planet, recall, "Nova");
    assert.equal(p.fighters, cap);
    assert.throws(() => outfit(p, planet, recall, "Nova"), /room/);
    assert.throws(() => outfit(p, planet, { ...recall, unit: "mines" }, "Nova"), /room/);
    outfit(p, planet, { ...recall, type: "deploy" }, "Nova");
    assert.deepEqual(p, { ship, fighters: cap - 1, mines: 12 });
  }
});

test("escorts never screen planetary assaults", () => {
  const p = { ship: 0, sector: 8, hull: 100, credits: 0, escort: true, fighters: 12 };
  const colony = { owner: "Jet", cash: 20, citadel: 0 };
  const w = { planets: { 8: colony } };
  raidColony(p, w, colony, { type: "raidPlanet", target: 8 }, now, "Nova", ships[0]);
  assert.deepEqual([p.hull, p.fighters], [90, 12]);
});
