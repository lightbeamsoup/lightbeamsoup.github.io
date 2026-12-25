import assert from "node:assert/strict";
import test from "node:test";
import { escortPreview, fighterCap, fitBay, resolveEscort } from "./escorts.js";
import { hunt, raid } from "./careers.js";
import { outfit, raidColony } from "./defenses.js";
import { shipLoss } from "./recovery-yard.js";
import { newPlayer, ships } from "./game.js";

const now = Date.UTC(2030, 0, 1);
const caps = [12, 16, 14, 24, 36, 30];

test("each ship launches up to a quarter of its fighter capacity rounded up", () => {
  for (const [ship, fighters] of caps.entries()) {
    assert.equal(fighterCap(ship), fighters);
    const p = { ship, fighters, escort: true };
    const launched = [3, 4, 4, 6, 9, 8][ship];
    const blocked = 3 * launched;
    assert.deepEqual(escortPreview(p, 40), {
      damage: 40 - blocked,
      launched,
      blocked,
      lost: 0,
      wear: blocked,
    });
    assert.deepEqual(p, { ship, fighters, escort: true });
  }
  const limited = { ship: 4, fighters: 2, reserveFighters: 25, escort: true };
  assert.deepEqual(escortPreview(limited, 5), { damage: 1, launched: 2, blocked: 4, lost: 0, wear: 4 });
});

test("stowed, legacy and empty bays do not change damage, wear or pilot data", () => {
  for (const p of [
    {},
    { fighters: 2 },
    { escort: "true", fighters: 2 },
    { escort: false, fighters: 12, wear: 49 },
    { escort: true, fighters: 0, reserveFighters: 20, wear: 10 },
  ]) {
    const before = structuredClone(p);
    const preview = escortPreview(p, 18);
    assert.deepEqual(preview, { damage: 18, launched: 0, blocked: 0, lost: 0, wear: p.wear ?? 0 });
    assert.equal(resolveEscort(p, preview), "");
    assert.deepEqual(p, before);
  }
});

test("only damage actually blocked counts toward a loss, including wear carried into a new bay", () => {
  const p = { ship: 0, escort: true, fighters: 3, wear: 46 };
  const first = escortPreview(p, 5);
  assert.deepEqual(first, { damage: 1, launched: 3, blocked: 4, lost: 1, wear: 0 });
  assert.match(resolveEscort(p, first), /Lost 1 fighter/);
  assert.deepEqual([p.fighters, p.wear], [2, 0]);
  for (let i = 0; i < 8; i++) resolveEscort(p, escortPreview(p, 24));
  assert.deepEqual([p.fighters, p.wear], [2, 48]);
  fitBay(p, 5);
  p.ship = 5;
  resolveEscort(p, escortPreview(p, 24));
  assert.deepEqual([p.fighters, p.wear], [1, 4]);
});

test("switching hulls and returning to Haven conserve fighters, reserves and wear", () => {
  for (const legacy of [{}, { fighters: 11 }]) {
    const before = structuredClone(legacy);
    fitBay(legacy, 1);
    assert.deepEqual(legacy, before);
  }
  const p = { ...newPlayer(), ship: 4, hangar: [0, 4], escort: true, fighters: 35, wear: 47 };
  shipLoss(p, ships);
  assert.deepEqual([p.ship, p.fighters, p.reserveFighters, p.wear], [0, 12, 23, 47]);
  for (const index of [3, 1, 5, 2, 0, 0, 4]) {
    fitBay(p, index);
    assert.equal(p.fighters, Math.min(35, caps[index]));
    assert.equal(p.fighters + p.reserveFighters, 35);
    assert.equal(p.wear, 47);
  }
});

test("convoy and bounty fights use the reduced damage and spend escorts only on success", () => {
  const w = {};
  const pirate = { sector: 8, hull: 9, credits: 0, ship: 0, escort: true, fighters: 3, wear: 43 };
  const before = structuredClone(pirate);
  assert.throws(() => raid(pirate, w, now, "Jet"), /Repair/);
  assert.deepEqual(pirate, before);
  pirate.hull = 10;
  assert.match(raid(pirate, w, now, "Jet"), /−9 hull.*Lost 1 fighter/);
  assert.deepEqual([pirate.hull, pirate.credits, pirate.fighters, pirate.wear], [1, 1200, 2, 2]);
  const parked = structuredClone(pirate);
  const hunter = { sector: 8, hull: 2, credits: 0, ship: 4, escort: true, fighters: 9, wear: 49 };
  const ready = structuredClone(hunter);
  assert.throws(() => hunt(hunter, w, now, "Nova", "Nobody"), /bounty/);
  assert.deepEqual(hunter, ready);
  assert.match(hunt(hunter, w, now, "Nova", "Jet"), /−1 hull.*Lost 1 fighter/);
  assert.deepEqual([hunter.hull, hunter.credits, hunter.fighters, hunter.wear], [1, 600, 8, 22]);
  assert.deepEqual(pirate, parked);
});

test("planetary recall uses the active fighter bay while mines stay capped at 12", () => {
  const recall = { type: "recall", unit: "fighters", qty: 1 };
  for (const [ship, cap] of caps.entries()) {
    const p = { ship, fighters: cap - 1, mines: 12, wear: 49 };
    const planet = { owner: "Nova", name: "Eden", citadel: 0, defense: { fighters: 2, mines: 1 } };
    outfit(p, planet, recall, "Nova");
    assert.equal(p.fighters, cap);
    assert.throws(() => outfit(p, planet, recall, "Nova"), /room/);
    assert.throws(() => outfit(p, planet, { ...recall, unit: "mines" }, "Nova"), /room/);
    outfit(p, planet, { ...recall, type: "deploy" }, "Nova");
    assert.deepEqual(p, { ship, fighters: cap - 1, mines: 12, wear: 49 });
  }
});

test("escorts never screen colony assaults", () => {
  const p = { ship: 0, sector: 8, hull: 100, credits: 0, escort: true, fighters: 12, wear: 49 };
  const colony = { owner: "Jet", cash: 20, citadel: 0 };
  const w = { planets: { 8: colony } };
  raidColony(p, w, colony, { type: "raidPlanet", target: 8 }, now, "Nova", ships[0]);
  assert.deepEqual([p.hull, p.fighters, p.wear], [90, 12, 49]);
});
