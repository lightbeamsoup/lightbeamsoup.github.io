import test from "node:test";
import assert from "node:assert/strict";
import { newPlayer, ships } from "./game.js";
import { reclaimCost, reclaimShip, shipLoss } from "./recovery-yard.js";

test("a destroyed starter returns to Haven for free even on an older save with no credits", () => {
  const p = { ...newPlayer(), sector: 9, hull: 0, fuel: 7, credits: 0 };
  delete p.wrecks;
  const log = shipLoss(p, ships);
  assert.match(log, /Haven/);
  assert.doesNotMatch(log, /Reclaim/);
  assert.deepEqual([p.ship, p.sector, p.hull, p.fuel, p.credits], [0, 1, 100, 100, 0]);
  assert.deepEqual(p.hangar, [0]);
  assert.deepEqual(p.wrecks, []);
  assert.equal(reclaimCost(ships[0]), 0);
});

test("loss impounds only the active hull, clears freight and rescues passengers without resetting progress", () => {
  const p = {
    ...newPlayer(),
    ship: 2,
    hangar: [0, 1, 2, 4],
    wrecks: [3],
    sector: 9,
    hull: 4,
    fuel: 31,
    cargo: [3, 4, 0, 2],
    passengers: 50,
    evaded: true,
    drive: 2,
    hold: 3,
    plating: 1,
    scanner: true,
    fighters: 5,
    mines: 3,
    probes: 2,
    bombs: 1,
    credits: 1300,
    colonies: [8, 1032],
    day: 20400,
    spent: 64,
    visited: [1, 4, 8, 9],
  };
  const before = structuredClone(p);
  const log = shipLoss(p, ships);
  assert.match(log, /Bison destroyed/);
  assert.match(log, /9 cargo units/);
  assert.match(log, /colonists reached safety/);
  assert.match(log, /1,770 cr/);
  assert.deepEqual(p, {
    ...before,
    ship: 0,
    hangar: [0, 1, 4],
    wrecks: [3, 2],
    sector: 1,
    hull: 100,
    fuel: 100,
    cargo: [0, 0, 0, 0],
    passengers: 0,
    evaded: false,
  });
  shipLoss(p, ships);
  assert.deepEqual(p.hangar, [0, 1, 4]);
  assert.deepEqual(p.wrecks, [3, 2]);
});

test("reclaim prices scale with ship value and include a fee for earned flagships", () => {
  assert.deepEqual(ships.map(reclaimCost), [0, 1050, 1770, 6750, 12000, 12000]);
  assert.equal(reclaimCost({ cost: 101 }), 16);
  assert.equal(reclaimCost({ cost: 500000 }), 20000);
});

test("reclaim rejects unearned ships, malformed selections and insufficient funds without mutation", () => {
  const p = newPlayer();
  delete p.wrecks;
  assert.throws(() => reclaimShip(p, 4, ships), /impounded/);
  p.wrecks = [1];
  p.credits = reclaimCost(ships[1]) - 1;
  const before = structuredClone(p);
  for (const i of [0, 2, 4, 5, 6, -1, 1.2, "1", [1], {}, null, undefined])
    assert.throws(() => reclaimShip(p, i, ships), /impounded/);
  assert.throws(() => reclaimShip(p, 1, ships), /credits/);
  assert.deepEqual(p, before);
});

test("a previously earned flagship can be recovered once without changing the active ship or its cargo", () => {
  const p = { ...newPlayer(), ship: 5, hangar: [0, 2, 5], wrecks: [1] };
  shipLoss(p, ships);
  p.ship = 2;
  p.passengers = 60;
  p.cargo = [50, 0, 0, 0];
  p.credits = reclaimCost(ships[5]);
  const before = structuredClone(p);
  assert.match(reclaimShip(p, 5, ships), /Revenant/);
  assert.deepEqual(p, { ...before, credits: 0, wrecks: [1], hangar: [0, 2, 5] });
  assert.throws(() => reclaimShip(p, 5, ships), /impounded/);
  assert.deepEqual(p.hangar, [0, 2, 5]);
});
