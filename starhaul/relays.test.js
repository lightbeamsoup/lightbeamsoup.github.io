import assert from "node:assert/strict";
import test from "node:test";
import { apply, newPlayer, newWorld, sectors, view } from "./game.js";
import { observationLabel } from "./intel.js";
import { coverageFor, relayLimit } from "./relays.js";
import { outpostPanel } from "./outpost-panel.js";

const start = Date.UTC(2030, 0, 1);
const hour = 3600000;
function network() {
  const p = { ...newPlayer(), torpedoes: 20, credits: 100000 },
    w = newWorld();
  let now = start;
  function at(id) {
    p.sector = id;
    p.evaded = true;
    if (!p.mapped.includes(id)) p.mapped.push(id);
    now += 10;
  }
  const act = (action) => apply(p, w, action, ++now, "Sky");
  const state = (time = now, dir = []) => view(p, w, time, "Sky", dir);
  const build = (target) => {
    at(target);
    act({ type: "outpost", target, op: "build" });
  };
  const found = (target) => {
    at(target);
    act({ type: "found", name: "Colony " + target });
  };
  return { p, w, at, act, state, build, found };
}

test("three mines, three posts, and colonies in three more systems fill nine feeds regardless of orbit count", () => {
  const { p, w, build, found, at, state } = network();
  const choices = sectors.filter((s) => s?.id >= 8 && s.id < 50);
  const mines = choices
    .filter((s) => s.kind === "belt")
    .slice(0, 3)
    .map((s) => s.id);
  const posts = choices
    .filter((s) => s.kind !== "belt")
    .slice(0, 3)
    .map((s) => s.id);
  const sites = [...mines, ...posts, 81, 82, 83];
  for (const id of [...mines, ...posts]) build(id);
  for (const id of [81, 82, 83]) found(id);
  for (let i = 0; i < 5; i++) found(posts[0]);
  // A lower numbered tenth sector must not displace an active sector.
  for (const id of [58, 59, 60]) found(id);
  at(1);
  const before = structuredClone([p, w]);
  const s = state(start + hour + 1000);
  assert.equal(relayLimit, 9);
  assert.deepEqual(s.coverage.active, sites);
  assert.equal(p.colonies.length, 11);
  assert.deepEqual(s.coverage.sites[posts[0]], { colony: true, post: true });
  for (const id of sites) {
    assert.equal(s.intel[id].method, "relay");
    assert.equal(s.intel[id].at, s.serverTime);
    if (sectors[id].kind === "empty") assert.equal(s.intel[id].job, null);
    else assert.equal(s.intel[id].job.good >= 0, true);
    assert.match(observationLabel(s.intel[id], s.serverTime), /^Live/);
  }
  assert.equal(s.planets[81].population, 106);
  assert.equal(s.planets[58].population, 100);
  assert.equal(s.intel[58].method, "visit");
  assert.equal(Object.values(s.intel).filter((r) => r.method === "relay").length, 9);
  assert.deepEqual([p, w], before);
});

test("changing feeds requires a visit, preserves a dated private snapshot and grants no remote powers", () => {
  const { p, w, build, found, at, state, act } = network();
  build(8);
  for (let i = 9; i <= 17; i++) found(i);
  w.outposts[8].cash = 135;
  w.outposts[8].stock[0] = 3;
  const live = state();
  assert.ok(live.coverage.active.includes(8));
  assert.equal(live.outposts[8].cash, 135);
  const panel = outpostPanel({ ...live, name: "Sky", season: 1 }, 8);
  assert.match(panel, /Sales balance.*135 cr/);
  assert.doesNotMatch(panel, /data-do="outpost-/);
  const transfer = { type: "relay", target: 17, replace: 8 };
  for (const [id, a] of [
    [1, transfer],
    [1, { ...transfer, target: 1 }],
    [8, { type: "relay", target: 8, replace: 9 }],
    [17, { ...transfer, replace: "8" }],
    [17, { ...transfer, replace: 77 }],
  ]) {
    at(id);
    const before = structuredClone([p, w]);
    assert.throws(() => act(a));
    assert.deepEqual([p, w], before);
  }
  const credits = p.credits;
  act(transfer);
  assert.equal(p.credits, credits);
  assert.equal(p.intel[8].site.stock[0], 0);
  assert.equal(p.relayArchive[8].site.cash, undefined);
  w.outposts[8].stock[0] = 4;
  at(1);
  const saved = JSON.parse(JSON.stringify(p));
  const s = view(saved, w, start + hour, "Sky");
  assert.equal(s.intel[17].method, "relay");
  assert.equal(s.intel[8].method, "archive");
  assert.equal(s.outposts[8].stock[0], 3);
  assert.equal(s.outposts[8].cash, undefined);
  assert.ok(!("relayArchive" in s.player));
  assert.match(observationLabel(s.intel[8], s.serverTime), /Last feed.*ago/);
  act({ type: "probe", to: 8 });
  assert.equal(state().outposts[8].stock[0], 4);
  assert.equal(state().intel[8].method, "probe");
  assert.equal(p.relayArchive[8], undefined);
});

test("ownership comes from the world, never a survey claim or another pilot's structures", () => {
  const { w, p, at, found, build } = network();
  found(8);
  build(9);
  at(4);
  const visitor = { ...newPlayer(), mapped: [1, 4, 8, 9], colonies: [8], relays: [8, 9, 10] };
  w.claims[8] = "Jet";
  const s = view(visitor, w, start + hour, "Jet");
  assert.deepEqual(s.coverage.active, []);
  assert.equal(s.intel[8], undefined);
  assert.equal(s.outposts[9], undefined);
  // Revalidate any stored assignment when control changes.
  w.planets[8].owner = "Jet";
  assert.deepEqual(coverageFor(p, w, "Sky").active, [9]);
  assert.deepEqual(coverageFor(visitor, w, "Jet").active, [8]);
});

test("the live view follows pilot arrivals, belt regeneration and raiders, without revealing unmonitored sectors", () => {
  const { w, state, build, at } = network();
  build(9);
  at(1);
  w.mines[9] = start + 120000;
  w.raids[9] = start + 1800000;
  const live = state(start + 1000, [
    { name: "Jet", sector: 9 },
    { name: "Rock", sector: 400 },
  ]);
  assert.deepEqual(live.intel[9].pilots, ["Jet"]);
  assert.equal(live.mines[9], 119);
  assert.equal(live.intel[9].enemy, null);
  assert.equal(live.intel[400], undefined);
  const later = state(start + hour * 2 + 1000, [{ name: "Jet", sector: 400 }]);
  assert.equal(later.outposts[9].stock[0], 2);
  assert.match(outpostPanel({ ...later, name: "Sky" }, 9), /Next unit/);
  assert.deepEqual(later.intel[9].pilots, []);
  assert.equal(later.mines[9], 0);
  assert.ok(later.intel[9].enemy);
  assert.equal(later.intel[400], undefined);
});

test("empty-sector posts report overnight NPC revenue only to the active feed owner", () => {
  const { p, w, build, at, state, act } = network();
  build(13);
  p.cargo[2] = 6;
  act({ type: "outpost", target: 13, op: "list", good: 2, qty: 6, revision: 0 });
  const last = p.intel[13];
  assert.equal(last.site.stock[2], 6);
  assert.equal(last.site.receipts, undefined);
  at(1);
  const observer = { ...newPlayer(), mapped: [1, 13], intel: { 13: last } };
  const later = start + 48 * hour;
  const report = state(later);
  assert.equal(report.markets[13], undefined);
  assert.equal(report.intel[13].job, null);
  assert.equal(report.outposts[13].stock[2], 0);
  assert.equal(report.outposts[13].cash, 6 * 168);
  assert.equal(report.outposts[13].receipts.length, 3);
  assert.match(outpostPanel({ ...report, name: "Sky" }, 13), /Recent sales/);
  const dated = view(observer, w, later, "Jet");
  assert.equal(dated.outposts[13].stock[2], 6);
  assert.equal(dated.outposts[13].receipts, undefined);
  observer.sector = 13;
  const present = view(observer, w, later, "Jet");
  assert.equal(present.outposts[13].stock[2], 0);
  assert.equal(present.outposts[13].receipts, undefined);
  assert.equal(present.outposts[13].cash, undefined);
  assert.equal(present.outposts[13].bids, undefined);
});
