import { test } from "node:test";
import assert from "node:assert/strict";
import { apply, newWorld, newPlayer, view, ships, dayOf, daily } from "./game.js";
import { fighterCap } from "./escorts.js";
import { hasRaider, region } from "./regions.js";

const now = Date.UTC(2030, 0, 1);
function battle(fields = {}) {
  const p = { ...newPlayer(), sector: 9, ship: 1, hangar: [0, 1], hull: 2, escort: false, ...fields },
    w = newWorld();
  p.mapped.push(p.sector);
  p.visited.push(p.sector);
  const act = (type, data = {}) => apply(p, w, { type, ...data }, now);
  const risk = () => act("fight", { lastStand: true, sector: p.sector, hull: p.hull, ship: p.ship });
  return { p, w, act, risk, read: () => view(p, w, now) };
}
test("a last stand requires explicit matching confirmation, turns and a lethal opponent", (t) => {
  const { p, w, act, risk } = battle();
  t.mock.method(crypto, "getRandomValues", () => assert.fail("rolled before confirmation"));
  const initial = structuredClone([p, w]);
  for (const data of [
    {},
    { lastStand: true },
    { lastStand: true, sector: 9, ship: 1, hull: 3 },
    { lastStand: 1, sector: 9, ship: 1, hull: 2 },
  ])
    assert.throws(() => act("fight", data), /confirm/);
  assert.deepEqual([p, w], initial);
  p.day = dayOf(now);
  p.spent = daily - 2;
  assert.throws(risk, /turns/);
  assert.equal(p.spent, daily - 2);
  p.hull = 100;
  assert.throws(risk, /forecast/);
});
test("both last-stand outcomes resolve only once with the real ship and fixed rescue price", (t) => {
  let roll = 127;
  t.mock.method(crypto, "getRandomValues", (arr) => arr.fill(roll));
  const loser = battle({ cargo: [0, 3, 1, 2], passengers: 3, credits: 1050 });
  const { act, p, read } = loser;
  loser.risk();
  assert.equal(read().turns, daily - 3);
  assert.deepEqual([p.sector, p.hull, p.ship, p.credits], [1, 100, 0, 1050]);
  assert.equal(read().available[1], false);
  assert.equal(read().career.kills, 0);
  assert.deepEqual(p.cargo, [0, 0, 0, 0]);
  assert.equal(p.passengers, 0);
  assert.ok(read().intel[9].enemy);
  assert.throws(() => act("ship", { index: 1 }), /Reclaim/);
  assert.throws(loser.risk);
  act("jump", { to: 4 });
  assert.throws(() => act("reclaim", { index: 1 }), /shipyard/);
  act("jump", { to: 1 });
  const balance = p.credits;
  act("reclaim", { index: 1, price: 0 });
  assert.equal(p.credits, balance - 1050);
  assert.throws(() => act("reclaim", { index: 1 }));
  act("ship", { index: 1 });
  assert.equal(p.credits, balance - 1050);
  roll = 128;
  const winner = battle();
  const bounty = winner.read().hostile.bounty;
  winner.risk();
  assert.equal(winner.read().career.kills, 1);
  assert.deepEqual(
    [winner.p.hull, winner.p.ship, winner.p.credits, winner.read().turns],
    [1, 1, 12500 + bounty, daily - 3],
  );
  assert.throws(winner.risk);
});
test("fighters can turn lethal damage into a win and all losses follow the preview", () => {
  const { act, p, read } = battle({ hull: 27 });
  assert.ok(read().hostile.damage >= p.hull);
  act("escort", { enabled: true, qty: 4 });
  const { hostile } = read();
  assert.deepEqual([hostile.incoming, hostile.damage, hostile.escort.lost], [32, 20, 1]);
  assert.equal(p.fighters, 20);
  act("fight", { damage: 0, lost: 0, intercepted: 12 });
  assert.deepEqual([p.hull, p.fighters], [7, 19]);
  assert.equal(read().career.kills, 1);
  assert.throws(() => act("fight"));
  assert.equal(p.fighters, 19);
});

test("fresh pilots screen all raiders, spend fighters and retain their hull", () => {
  const { act, p, read } = battle({ escort: true, ship: 0, hull: 100 });
  const before = read();
  assert.ok(newPlayer().escort);
  assert.equal(before.hostile.damage, 0);
  assert.equal(before.hostile.escort.lost, 3);
  act("fight");
  assert.equal(p.fighters, 17);
  assert.equal(p.hull, 100);
  assert.equal(read().hostile, null);
  assert.equal(p.credits, 12500 + before.hostile.bounty);
});

test("invalid fighter orders and stale last stands cannot spend a fighter or risk a ship", () => {
  const { act, p, read, risk, w } = battle();
  const before = structuredClone([p, w]);
  for (const qty of [21, -1, null, 1.1, NaN, Infinity, "1", [1], {}]) {
    assert.throws(() => act("escort", { enabled: true, qty }), /fighter limit/);
  }
  assert.throws(() => act("escort", { enabled: false, qty: 1 }), /fighter limit/);
  assert.deepEqual([p, w], before);
  act("escort", { enabled: true });
  assert.equal(read().hostile.damage, 0);
  assert.throws(risk, /forecast/);
  assert.equal(p.fighters, 20);
  assert.equal(p.hull, 2);
});

test("evading saves fighters, does not clear a raider for others and supports emergency decoys", () => {
  for (const left of [0, 1, 96]) {
    const { act, p, w, read } = battle({ escort: true, hull: 1, day: dayOf(now), spent: daily - left });
    act("evade");
    assert.equal(read().hostile, null);
    assert.equal(read().turns, Math.max(left - 1, 0));
    assert.equal(p.credits, left > 0 ? 12500 : 12380);
    assert.equal(p.hull, 1);
    assert.equal(p.fighters, 20);
    assert.ok(view({ ...p, evaded: false }, w, now, "Other").hostile);
    assert.throws(() => act("evade"), /left/);
  }
});
test("stock, ship transfers and reserve reloads enforce all six fighter limits", () => {
  for (const index of ships.keys()) {
    const cap = fighterCap(index);
    const { act, p } = battle({ ship: index, sector: 1, hangar: index ? [0, index] : [0], credits: 30000 });
    act("stock", { unit: "fighters", qty: cap - 20 });
    assert.throws(() => act("stock", { unit: "fighters", qty: 1 }));
    if (!index) continue;
    act("ship", { index: 0 });
    assert.deepEqual([p.fighters, p.reserveFighters], [60, cap - 60]);
    p.fighters -= 1;
    act("reload");
    assert.deepEqual([p.fighters, p.reserveFighters], [60, cap - 61]);
    act("ship", { index });
    assert.equal(p.fighters, cap - 1);
    assert.equal(p.reserveFighters, 0);
  }
});
test("the same raider tier in a hot region hits harder and pays a premium", () => {
  const byRisk = {};
  for (let id = 38; id <= 1024; id++)
    if (hasRaider(id) && id % 5 === 0) byRisk[region(id).danger] = battle({ sector: id }).read().hostile;
  assert.equal(byRisk.calm.bounty, 783);
  assert.equal(byRisk.hot.bounty - byRisk.calm.bounty, 250);
  assert.equal(byRisk.hot.damage - byRisk.calm.damage, 6);
});
