import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  daily,
  dayOf,
  fuelCost,
  newPlayer,
  newWorld,
  plotFlight,
  route,
  sectors,
  ships,
  turnsLeft,
  view,
} from "./game.js";
import { wormhole } from "./regions.js";

const now = Date.UTC(2031, 0, 1);
const all = sectors.slice(1).map((s) => s.id);
function flight(w = newWorld(), name = "Nova") {
  const p = newPlayer();
  const act = (action) => apply(p, w, action, now, name);
  const state = () => view(p, w, now, name);
  const reject = (action, pattern) => {
    const before = structuredClone([p, w]);
    assert.throws(() => act(action), pattern);
    assert.deepEqual([p, w], before);
  };
  act({ type: "jump", to: 4 });
  act({ type: "jump", to: 8 });
  return { p, w, act, state, reject };
}
const cross = (to) => ({ type: "wormhole", to });
const travel = (to, turns, jumps) => ({ type: "travel", via: true, to, turns, jumps });

test("the first crossing charts the exit and pays once, even on return and replay", () => {
  const { p, w, act, state, reject } = flight();
  const { credits, fuel, spent } = p;
  assert.deepEqual(plotFlight(p, 588).path, []);
  reject(travel(588, 3, 1));
  reject({ type: "probe", to: 588 });
  reject({ type: "jump", to: 588 });
  for (const to of [null, 8, 4, 589, "588", -1]) reject(cross(to));
  act(cross(588));
  assert.equal(p.sector, 588);
  assert.equal(p.credits, credits + 1500);
  assert.equal(w.claims[588], "Nova");
  assert.ok(p.mapped.includes(588));
  assert.equal(state().intel[8].method, "visit");
  reject(cross(588));
  assert.deepEqual(plotFlight(p, 8), { path: [588, 8], turns: 3, crossings: 1 });
  act(travel(8, 3, 1));
  reject(travel(8, 3, 1));
  act(cross(588));
  assert.equal(p.credits, credits + 1500);
  assert.equal(p.fuel, fuel - 3 * fuelCost(p));
  assert.equal(p.spent, spent + 9);
  assert.deepEqual(p.visited, [1, 4, 8, 588]);
});

test("every ship pays one jump of fuel and one extra turn in both directions at all gates", () => {
  for (const ship of ships.keys())
    for (const id of all.filter(wormhole)) {
      const to = wormhole(id),
        turns = ships[ship].turns + 1,
        w = newWorld();
      const p = { ...newPlayer(), ship, sector: id, visited: [id], mapped: [id] };
      const cost = fuelCost(p);
      apply(p, w, cross(to), now);
      assert.equal(p.sector, to);
      assert.equal(p.fuel, 100 - cost);
      assert.equal(p.spent, turns);
      assert.equal(view(p, w, now).hostile, null);
      apply(p, w, travel(id, turns, 1), now);
      assert.equal(p.sector, id);
      assert.equal(p.fuel, 100 - 2 * cost);
      assert.equal(p.spent, 2 * turns);
    }
});

test("a rescue cannot bypass the crossing surcharge or the daily turn limit", () => {
  const { p, w, act, reject } = flight();
  p.fuel = 0;
  reject(cross(588), /fuel/);
  reject({ type: "rescue" });
  p.credits = 0;
  p.spent = daily - ships[p.ship].turns;
  act({ type: "rescue" });
  assert.equal(p.fuel, fuelCost(p));
  reject({ type: "rescue" });
  reject(cross(588), /turns/);
  p.spent = daily;
  reject(cross(588), /turns/);
  const tomorrow = now + 86400000;
  apply(p, w, cross(588), tomorrow);
  assert.equal(p.day, dayOf(tomorrow));
  assert.equal(turnsLeft(p, tomorrow), daily - 3);
  assert.equal(p.fuel, 0);
});

test("travel uses a scouted destination, rechecks the full cost and ignores an invented path", () => {
  const { p, act, state, reject } = flight();
  act(cross(588));
  act({ type: "probe", to: 589 });
  act(cross(8));
  assert.ok(!p.mapped.includes(589) && p.scouted.includes(589));
  assert.deepEqual(plotFlight(p, 589, state().chart), { path: [8, 588, 589], turns: 5, crossings: 1 });
  const trip = travel(589, 5, 2);
  reject({ ...trip, via: false });
  reject({ ...trip, turns: 4 });
  reject({ ...trip, jumps: 1 });
  reject({ ...trip, turns: "5" });
  p.fuel = 2 * fuelCost(p) - 1;
  reject(trip, /fuel/);
  p.fuel++;
  p.spent = daily - 4;
  reject(trip, /turns/);
  p.spent--;
  const cash = p.credits;
  act({ ...trip, path: [8, 589] });
  assert.equal(p.sector, 589);
  assert.equal(p.fuel, 0);
  assert.equal(turnsLeft(p, now), 0);
  assert.equal(p.credits, cash + 1500);
  assert.ok(p.mapped.includes(589) && !p.scouted.includes(589));
});

test("a two-gate route rechecks shared access and preserves another pilot’s discoveries", () => {
  const first = flight(),
    second = flight(first.w, "Echo");
  const social = (actor, op, data) => actor.act({ type: "social", op, corp: 1, ...data });
  social(first, "create", { name: "Axiom Scouts" });
  social(first, "invite", { target: "Echo" });
  social(second, "accept", { target: 1 });
  social(first, "share", { enabled: true });
  first.act(cross(588));
  first.act({ type: "jump", to: 589 });
  first.act(cross(808));
  const { p, w, act, state, reject } = second;
  assert.ok(!p.mapped.includes(588) && !p.scouted.includes(588));
  assert.deepEqual(plotFlight(p, 808, state().chart), { path: [8, 588, 589, 808], turns: 8, crossings: 2 });
  const trip = travel(808, 8, 3);
  social(first, "share", { enabled: false });
  reject(trip);
  social(first, "share", { enabled: true });
  const { credits, fuel, spent } = p;
  act(trip);
  assert.equal(p.sector, 808);
  assert.equal(p.credits, credits + 3 * 350);
  assert.equal(p.fuel, fuel - 3 * fuelCost(p));
  assert.equal(p.spent, spent + 8);
  social(first, "share", { enabled: false });
  for (const id of [588, 589, 808]) {
    assert.ok(p.mapped.includes(id));
    assert.equal(w.claims[id], "Nova");
  }
});

test("a raider after a crossing stops travel and charges only completed legs", () => {
  const { p, act, state } = flight();
  act({ type: "probe", to: 10 });
  act(cross(588));
  const { fuel, spent } = p;
  assert.ok(p.scouted.includes(9) && !p.mapped.includes(9));
  assert.deepEqual(plotFlight(p, 10, state().chart), { path: [588, 8, 9, 10], turns: 7, crossings: 1 });
  act(travel(10, 7, 3));
  assert.ok(state().hostile);
  assert.equal(p.sector, 9);
  assert.equal(p.spent, spent + 5);
  assert.equal(p.fuel, fuel - 2 * fuelCost(p));
  assert.ok(p.visited.includes(9) && !p.visited.includes(10));
});

test("the gate surcharge changes the fastest course for ships with different jump costs", () => {
  // The two crossings save a jump. A Swift saves a turn by taking the long
  // way, while a Bison saves a turn by using the gates.
  const sector = 483,
    target = 658;
  const scout = plotFlight({ sector, ship: 1 }, target, all);
  const freighter = plotFlight({ sector, ship: 2 }, target, all);
  assert.deepEqual([scout.path.length - 1, scout.crossings, scout.turns], [12, 0, 12]);
  assert.deepEqual([freighter.path.length - 1, freighter.crossings, freighter.turns], [11, 2, 35]);
});

test("dead ends retain their sole entrance, and ordinary routing stays gate-free", () => {
  const p = newPlayer();
  for (const id of all.filter((i) => sectors[i].links.length === 1)) {
    assert.throws(() => apply({ ...p, sector: id }, newWorld(), cross(null), now));
    const [neighbor] = sectors[id].links;
    const incoming = plotFlight(p, id, all);
    const outgoing = plotFlight({ ...p, sector: id }, 1, all);
    assert.deepEqual(incoming.path.slice(-2), [neighbor, id]);
    assert.deepEqual(outgoing.path.slice(0, 2), [id, neighbor]);
    assert.equal(incoming.turns, outgoing.turns);
  }
  assert.equal(route({ ...p, sector: 8 }, 588, all).length - 1, 17);
});
