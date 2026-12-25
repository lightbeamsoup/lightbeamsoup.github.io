import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  newPlayer,
  newWorld,
  probePath,
  scannerPrice,
  sectors,
  turnsLeft,
  view,
} from "./game.js";

const now = Date.UTC(2030, 0, 1);
const fit = { type: "upgrade", part: "scanner" };
const scan = { type: "scan" };
const probe = (to) => ({ type: "probe", to });
const jump = (to) => ({ type: "jump", to });

test("one probe surveys a four-hop path without moving or awarding exploration credit", () => {
  const p = newPlayer(),
    w = newWorld();
  const before = structuredClone(p);
  assert.deepEqual(probePath(p, 23), [1, 4, 7, 10, 23]);
  assert.deepEqual(probePath(p, 42), []);
  apply(p, w, probe(23), now, "Nova");
  const state = view(p, w, now, "Nova");
  for (const sector of [4, 7, 10, 23]) {
    assert.ok(state.chart.includes(sector));
    assert.equal(state.intel[sector].method, "probe");
  }
  assert.equal(state.intel[8], undefined);
  assert.deepEqual(p.scouted, [10, 23]);
  for (const key of ["sector", "credits", "fuel", "mapped", "visited"]) assert.deepEqual(p[key], before[key]);
  assert.deepEqual(w.claims, {});
  assert.equal(state.turns, daily - 1);
  assert.equal(p.probes, before.probes - 1);
  assert.throws(() => apply(p, w, probe(10), now), /probe/);
  apply(p, w, { type: "travel", to: 10 }, now + 1, "Nova");
  assert.deepEqual(p.visited, [1, 4, 7, 10]);
  assert.deepEqual(p.scouted, [23]);
  assert.ok(p.mapped.includes(10));
  assert.deepEqual(w.claims, { 10: "Nova" });
  assert.equal(p.credits, before.credits + 150 + 150 + 1500);
});

test("invalid targets, missing equipment and exhausted turns leave probes and reports untouched", () => {
  const p = newPlayer(),
    w = newWorld();
  const untouched = structuredClone([p, w]);
  for (const to of [undefined, null, "4", [4], {}, 1.5, -1, 0, 1, 42, 1025])
    assert.throws(() => apply(p, w, probe(to), now), /sector/);
  assert.throws(() => apply(p, w, scan, now), /scanner/);
  assert.deepEqual([p, w], untouched);
  apply(p, w, fit, now);
  Object.assign(p, { day: dayOf(now), spent: daily });
  const exhausted = structuredClone([p, w]);
  for (const action of [scan, probe(8)]) assert.throws(() => apply(p, w, action, now), /turns/);
  assert.deepEqual([p, w], exhausted);
  apply(p, w, probe(8), now + 86400000);
  assert.equal(p.spent, 1);
  assert.equal(p.probes, 0);
});

test("a reusable scanner covers adjacent sectors for one turn without using probes", () => {
  const p = newPlayer(),
    w = newWorld();
  const credits = p.credits;
  apply(p, w, fit, now);
  assert.equal(p.credits, credits - scannerPrice);
  apply(p, w, jump(4), now);
  const before = structuredClone(p);
  for (let i = 1; i <= 2; i++) {
    apply(p, w, scan, now + i);
    const state = view(p, w, now + i);
    assert.equal(turnsLeft(p, now), turnsLeft(before, now) - i);
    for (const id of sectors[4].links) {
      assert.equal(state.intel[id].method, "scan");
      assert.equal(state.intel[id].at, now + i);
    }
    assert.equal(state.intel[10], undefined);
    assert.deepEqual(p.scouted, [8, 9]);
    assert.equal(state.markets[9], undefined);
    for (const key of ["probes", "fuel", "credits", "visited", "mapped"])
      assert.deepEqual(p[key], before[key]);
  }
});

test("saved market, planet and raider reports stay fixed until the next observation", () => {
  const scout = newPlayer(),
    trader = newPlayer(),
    w = newWorld();
  for (const action of [fit, jump(4), scan]) apply(scout, w, action, now, "Nova");
  const original = view(scout, w, now, "Nova");
  assert.ok(original.threats.includes(9));
  assert.ok(original.intel[9].enemy);
  const saved = JSON.parse(JSON.stringify(scout));
  const buy = { type: "buy", good: 0, qty: 10, price: original.markets[8][0].buy };
  for (const action of [jump(4), jump(8), buy, { type: "found", name: "Eden" }, jump(9), { type: "fight" }])
    apply(trader, w, action, now + 1, "Jet");
  const stale = view(saved, w, now + 2000, "Nova");
  assert.ok(!("intel" in stale.player));
  assert.deepEqual(stale.markets[8], original.markets[8]);
  assert.deepEqual(stale.intel[9], original.intel[9]);
  assert.equal(stale.planets[8], undefined);
  assert.deepEqual(saved, scout);
  apply(saved, w, scan, now + 3000, "Nova");
  const fresh = view(saved, w, now + 3000, "Nova");
  assert.equal(fresh.markets[8][0].stock, original.markets[8][0].stock - 10);
  assert.notEqual(fresh.markets[8][0].buy, original.markets[8][0].buy);
  assert.equal(fresh.planets[8].name, "Eden");
  assert.ok(!fresh.threats.includes(9));
  assert.equal(fresh.intel[9].enemy, null);
  const later = now + 3600000;
  assert.deepEqual(view(saved, w, later, "Nova").planets[8], fresh.planets[8]);
  apply(saved, w, scan, later, "Nova");
  const updated = view(saved, w, later, "Nova");
  assert.ok(updated.planets[8].population > fresh.planets[8].population);
  assert.ok(updated.threats.includes(9));
});

test("a corporation sees a pilot arrive in sector 4 without a duplicate sighting at departure from 8", () => {
  const watcher = newPlayer(),
    visitor = newPlayer(),
    w = newWorld();
  apply(watcher, w, { type: "social", op: "create", name: "Wings" }, now, "Nova");
  const corp = view(watcher, w, now, "Nova").social.corp.id;
  apply(watcher, w, { type: "social", op: "invite", corp, target: "Jet" }, now, "Nova");
  apply(visitor, w, { type: "social", op: "accept", target: corp }, now, "Jet");
  apply(watcher, w, probe(8), now, "Nova");
  for (const to of [4, 8, 4]) apply(visitor, w, jump(to), now + 1, "Jet");
  const roster = [{ name: "Jet", sector: 4, intel: JSON.stringify(visitor.intel) }];
  const { intel } = view(watcher, w, now + 2, "Nova", roster);
  assert.equal(intel[8].by, "Jet");
  assert.equal(intel[8].at, intel[4].at);
  assert.deepEqual(intel[8].pilots, []);
  assert.deepEqual(intel[4].pilots, ["Jet"]);
});
