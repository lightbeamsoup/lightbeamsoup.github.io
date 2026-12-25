import assert from "node:assert/strict";
import test from "node:test";
import {
  apply,
  capacity,
  rangeFor,
  daily,
  dayOf,
  newPlayer,
  newWorld,
  route,
  sectors,
  ships,
  total,
  totalPrice,
  view,
} from "./game.js";

const start = 1_800_000_000_000;
const minute = 60_000;

function flight(w = newWorld(), name = "Nova") {
  const p = newPlayer();
  const act = (action, elapsed = 0) => apply(p, w, action, start + elapsed, name);
  const state = (elapsed = 0) => view(p, w, start + elapsed);
  const order = (type, qty, good = 0) => {
    const item = state().markets[p.sector][good];
    return { type, qty, good, stock: item.stock, price: item[type] };
  };
  return { p, w, act, state, order };
}

test("all 1,024 sectors are reachable by unique, two-way links", () => {
  assert.equal(total, 1024);
  const seen = new Set([1]);
  for (const id of seen) {
    const { links } = sectors[id];
    assert.equal(new Set(links).size, links.length);
    for (const next of links) {
      assert.notEqual(next, id);
      assert.ok(sectors[next].links.includes(id));
      seen.add(next);
    }
  }
  assert.equal(seen.size, total);
});

test("an unexplored sector can end a route but cannot serve as a shortcut", () => {
  const { p, w, act } = flight();
  const other = flight(w, "Echo");
  assert.deepEqual(route(p, 8), [1, 4, 8]);
  assert.deepEqual(route(p, 20), []);
  assert.throws(() => act({ type: "jump", to: 8 }));
  assert.throws(() => act({ type: "travel", to: 8 }));
  act({ type: "jump", to: 4 });
  act({ type: "jump", to: 8 });
  assert.ok(p.mapped.includes(8));
  assert.deepEqual(route(p, 20), [8, 20]);
  assert.equal(other.p.mapped.includes(8), false);
  assert.equal(other.state().claims[8], undefined);
  other.act({ type: "jump", to: 4 });
  other.act({ type: "jump", to: 8 });
  assert.equal(other.state().claims[8], "Nova");
  assert.ok(p.credits > other.p.credits);
  const credits = p.credits;
  act({ type: "jump", to: 4 });
  act({ type: "jump", to: 8 });
  assert.equal(p.credits, credits);
});

test("multi-jump travel checks the entire turn cost before leaving", () => {
  const { p, act } = flight();
  const trip = { type: "travel", to: 6, path: [1, 6] };
  p.day = dayOf(start);
  p.spent = daily - 3;
  assert.throws(() => act(trip));
  assert.deepEqual(p.visited, [1]);
  assert.equal(p.sector, 1);
  p.spent--;
  act(trip);
  assert.deepEqual(p.visited, [1, 2, 6]);
  assert.equal(p.sector, 6);
  assert.equal(p.spent, daily);
});

test("bulk orders pay the changing unit price and immediately affect other pilots", () => {
  const { p, w, act, state, order } = flight();
  const other = flight(w, "Echo");
  const item = state().markets[1][0],
    credits = p.credits;
  const buy = order("buy", 20);
  act({ ...buy, cost: 0 });
  const cost = totalPrice(item, 0, 20, true);
  assert.ok(cost > 20 * item.buy);
  assert.equal(p.credits, credits - cost);
  assert.equal(p.cargo[0], 20);
  assert.equal(other.state().markets[1][0].stock, item.stock - 20);
  assert.throws(() => other.act(buy));
  act(order("sell", 20));
  assert.equal(p.cargo[0], 0);
  assert.deepEqual(state().markets[1][0], item);
  assert.ok(p.credits < credits);
});

test("malformed, forged, unaffordable and oversized orders cannot move cargo or funds", () => {
  const { p, w, act, order } = flight();
  const buy = order("buy", 1);
  const before = structuredClone([p, w]);
  for (const type of ["buy", "sell"]) {
    const valid = order(type, 1);
    for (const qty of [-1, 0, 1.5, "1", null, capacity(p) + 1, Number.MAX_SAFE_INTEGER])
      assert.throws(() => act({ ...valid, qty }));
    for (const good of [-1, "0", 4, 0.5]) assert.throws(() => act({ ...valid, good }));
  }
  assert.throws(() => act({ ...buy, price: 0 }));
  assert.throws(() => act({ ...buy, stock: buy.stock + 1 }));
  assert.throws(() => act(order("sell", 1)));
  assert.deepEqual([p, w], before);
  p.credits = buy.price - 1;
  assert.throws(() => act(buy));
  p.credits = buy.price;
  p.cargo[1] = capacity(p);
  assert.throws(() => act(buy));
  assert.equal(p.credits, buy.price);
  assert.deepEqual(w.ports, {});
});

test("supply recovers one unit per minute in either direction without overshooting", () => {
  for (const [stock, step] of [
    [0, 1],
    [210, -1],
  ]) {
    const { p, w, state, order, act } = flight();
    const target = state().markets[1][0];
    w.ports[1] = { 0: { stock, at: start } };
    p.cargo[0] = 1;
    assert.throws(() => act(order(stock ? "sell" : "buy", 1)));
    assert.equal(state(minute - 1).markets[1][0].stock, stock);
    assert.equal(state(2 * minute).markets[1][0].stock, stock + 2 * step);
    assert.deepEqual(state(500 * minute).markets[1][0], target);
  }
});

test("a mining belt has no port and its cooldown is shared", () => {
  const { p, w, act, order } = flight();
  const other = flight(w, "Echo");
  const buy = order("buy", 1);
  assert.throws(() => act({ type: "mine" }));
  p.sector = other.p.sector = 6;
  assert.throws(() => act(buy));
  p.cargo[0] = capacity(p) - 4;
  assert.throws(() => act({ type: "mine" }));
  p.cargo[0] = 0;
  act({ type: "mine" });
  assert.deepEqual(p.cargo, [4, 0, 0, 1]);
  assert.equal(other.state().mines[6], 120);
  assert.throws(() => other.act({ type: "mine" }, 2 * minute - 1));
  other.act({ type: "mine" }, 2 * minute);
  assert.deepEqual(other.p.cargo, p.cargo);
});

test("open space has neither public goods nor ore but supports colonies and tiered discovery rewards", () => {
  const { p, w, act, state } = flight();
  p.sector = 13;
  p.mapped.push(13);
  const before = p.credits;
  act({ type: "jump", to: 14 });
  assert.equal(p.credits, before + 350);
  assert.equal(state().job, null);
  for (const type of ["mine", "buy", "sell", "job", "repair", "refuel", "rescue"])
    assert.throws(() => act({ type }));
  act({ type: "found", name: "Thorn" });
  assert.equal(state().planets[14].name, "Thorn");
  const echo = flight(w, "Echo");
  echo.p.sector = 13;
  echo.act({ type: "jump", to: 14 });
  assert.equal(echo.p.credits, before + 150);
  p.sector = 8;
  act({ type: "jump", to: 9 });
  assert.equal(p.credits, before + 350 + 700);
});

test("ship transfers charge once and require enough space for cargo", () => {
  const { p, act } = flight();
  const switchTo = (index) => act({ type: "ship", index, cost: 0 });
  const credits = p.credits;
  assert.throws(() => switchTo(3));
  switchTo(2);
  assert.equal(capacity(p), ships[2].hold);
  p.cargo[0] = ships[0].hold + 1;
  assert.throws(() => switchTo(0));
  p.cargo[0]--;
  switchTo(0);
  switchTo(2);
  assert.deepEqual(p.hangar, [0, 2]);
  assert.equal(p.credits, credits - ships[2].cost);
});

test("hold and drive upgrades cost more per level and stop at level three", () => {
  const { p, act } = flight();
  p.credits = 56_000;
  const upgrade = (part) => act({ type: "upgrade", part, level: 99, cost: 0 });
  assert.throws(() => upgrade("credits"));
  const hold = capacity(p),
    range = rangeFor(p);
  for (const part of ["hold", "drive"]) {
    for (let i = 0; i < 3; i++) {
      const credits = p.credits;
      upgrade(part);
      assert.equal(p[part], i + 1);
      assert.equal(p.credits, credits - 4000 * 2 ** i);
    }
    assert.throws(() => upgrade(part));
  }
  assert.equal(capacity(p), hold + 30);
  assert.equal(rangeFor(p), range + 3);
  assert.equal(p.credits, 0);
});

test("turns are per ship and reset at midnight UTC, including multi-hop travel", () => {
  const { p, w } = flight();
  const midnight = Date.UTC(2026, 8, 3),
    now = midnight - 1;
  apply(p, w, { type: "jump", to: 2 }, now);
  assert.equal(view(p, w, now).turns, 94);
  apply(p, w, { type: "jump", to: 1 }, now);
  apply(p, w, { type: "ship", index: 1 }, now);
  assert.equal(view(p, w, now).turns, 92);
  p.spent = 95;
  assert.throws(() => apply(p, w, { type: "travel", to: 6 }, now), /turns/);
  assert.equal(p.sector, 1);
  apply(p, w, { type: "jump", to: 2 }, now);
  assert.throws(() => apply(p, w, { type: "jump", to: 1 }, now), /turns/);
  assert.equal(view(p, w, midnight).turns, 96);
  apply(p, w, { type: "jump", to: 1 }, midnight);
  assert.equal(view(p, w, midnight).turns, 95);
});
test("NPC intercepts block trade, can be evaded or defeated and respawn", () => {
  const p = newPlayer(),
    w = newWorld();
  const act = (a) => apply(p, w, a, start);
  act({ type: "jump", to: 2 });
  act({ type: "jump", to: 17 });
  assert.ok(view(p, w, start).hostile);
  assert.throws(() => act({ type: "buy" }), /Hostile/);
  act({ type: "evade" });
  assert.equal(view(p, w, start).hostile, null);
  act({ type: "jump", to: 2 });
  act({ type: "jump", to: 17 });
  const original = p.credits;
  act({ type: "fight" });
  assert.ok(p.hull === 100 && p.fighters < 20 && p.credits > original);
  assert.equal(view(p, w, start).career.standing, 2);
  assert.equal(view(p, w, start).hostile, null);
  assert.ok(view(p, w, start + 30 * minute).hostile);
  act({ type: "travel", to: 1 });
  assert.throws(() => act({ type: "ship", index: 4 }), /rank/);
});

test("galaxy news persists across pilots without changing discovery maps", () => {
  const w = newWorld(),
    a = flight(w, "Comet"),
    b = flight(w, "Lark");
  a.act({ type: "board", qty: 16 });
  a.act({ type: "disembark" });
  assert.equal(a.p.passengers, 0);
  a.act({ type: "jump", to: 4 });
  a.act({ type: "jump", to: 8 });
  a.act({ type: "found", name: "Xanadu" });
  assert.match(b.state().bulletin[0].message, /Comet founded Xanadu/);
  assert.equal(b.state().planets[8], undefined);
});
